import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { decryptMessage, encryptMessage } from "../lib/crypto";
import {
  createRoomClient,
  type EncryptedMessageRow,
  type PartnerRole,
  type RoomConfig,
} from "../lib/supabase";

export interface DecryptedMessage {
  id: string;
  sender: PartnerRole;
  recipient: PartnerRole;
  text: string;
  decryptionFailed: boolean;
  createdAt: string;
  seenAt: string | null;
}

interface UseChatOptions {
  roomConfig: RoomConfig;
  role: PartnerRole;
  cryptoKey: CryptoKey;
}

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function deriveChannelName(roomSecret: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`2gether-channel:${roomSecret}`)
  );
  const hex = Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `room:${hex}`;
}

export function useChat({ roomConfig, role, cryptoKey }: UseChatOptions) {
  const partnerRole: PartnerRole =
    role === "partner_a" ? "partner_b" : "partner_a";

  const client = useMemo(() => createRoomClient(roomConfig), [roomConfig]);

  const [messages, setMessages] = useState<DecryptedMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  const decryptRow = useCallback(
    async (row: EncryptedMessageRow): Promise<DecryptedMessage> => {
      try {
        const text = await decryptMessage(row.ciphertext, row.iv, cryptoKey);
        return {
          id: row.id,
          sender: row.sender,
          recipient: row.recipient,
          text,
          decryptionFailed: false,
          createdAt: row.created_at,
          seenAt: row.seen_at,
        };
      } catch {
        return {
          id: row.id,
          sender: row.sender,
          recipient: row.recipient,
          text: "[Şifre çözülemedi — ortak parola eşleşmiyor]",
          decryptionFailed: true,
          createdAt: row.created_at,
          seenAt: row.seen_at,
        };
      }
    },
    [cryptoKey]
  );

  const broadcastSync = useCallback(() => {
    void channelRef.current?.send({
      type: "broadcast",
      event: "sync",
      payload: { sender: role, ts: Date.now() },
    });
  }, [role]);

  const fetchMessages = useCallback(async () => {
    const { data, error: fetchErr } = await client
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true });

    if (fetchErr) {
      setError(`Veritabanı bağlantı hatası: ${fetchErr.message}`);
      return;
    }

    const rows = (data ?? []) as EncryptedMessageRow[];
    const decrypted = await Promise.all(rows.map(decryptRow));
    setMessages(decrypted);
    setError(null);
  }, [client, decryptRow]);

  // Hard-delete all messages seen by current user
  const purgeSeenMessages = useCallback(async () => {
    try {
      await client
        .from("messages")
        .delete()
        .eq("recipient", role)
        .not("seen_at", "is", null);

      setMessages((prev) =>
        prev.filter((m) => !(m.recipient === role && m.seenAt !== null))
      );
      broadcastSync();
    } catch {
      // Best-effort cleanup
    }
  }, [broadcastSync, client, role]);

  const markUnseenAsSeen = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const now = new Date().toISOString();
      const { error: updateErr } = await client
        .from("messages")
        .update({ seen_at: now })
        .in("id", ids)
        .eq("recipient", role)
        .is("seen_at", null);

      if (!updateErr) {
        setMessages((prev) =>
          prev.map((m) => (ids.includes(m.id) ? { ...m, seenAt: now } : m))
        );
        broadcastSync();
      }
    },
    [broadcastSync, client, role]
  );

  // Initial load + crash-recovery purge + Realtime Broadcast & Presence channel
  useEffect(() => {
    let active = true;
    let activeChannel: RealtimeChannel | null = null;

    async function init() {
      setLoading(true);
      setError(null);

      // 1. Startup safety net: remove any seen messages left over from an abrupt crash
      await client
        .from("messages")
        .delete()
        .eq("recipient", role)
        .not("seen_at", "is", null);

      if (!active) return;

      // 2. Fetch remaining active messages via PostgREST (uses x-room-secret header)
      await fetchMessages();
      if (!active) return;
      setLoading(false);

      // 3. Subscribe to secret-derived Broadcast & Presence channel
      // (Bypasses postgres_changes limitation where WebSockets cannot send x-room-secret)
      const channelName = await deriveChannelName(roomConfig.roomSecret);
      if (!active) return;

      const channel = client
        .channel(channelName, {
          config: {
            presence: { key: role },
          },
        })
        .on("broadcast", { event: "sync" }, () => {
          void fetchMessages();
        })
        .on("presence", { event: "sync" }, () => {
          const state = channel.presenceState();
          setPartnerOnline(Boolean(state[partnerRole]?.length));
        })
        .on("broadcast", { event: "typing" }, (payload) => {
          if (payload.payload?.sender === partnerRole) {
            setPartnerTyping(true);
            if (typingTimeoutRef.current) {
              window.clearTimeout(typingTimeoutRef.current);
            }
            typingTimeoutRef.current = window.setTimeout(() => {
              setPartnerTyping(false);
            }, 2500);
          }
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel.track({ online_at: new Date().toISOString() });
          }
        });

      activeChannel = channel;
      channelRef.current = channel;
    }

    void init();

    return () => {
      active = false;
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
      if (activeChannel) {
        void client.removeChannel(activeChannel);
      }
      channelRef.current = null;
    };
  }, [client, fetchMessages, partnerRole, role, roomConfig.roomSecret]);

  // Mark incoming messages as seen & re-sync whenever window regains focus
  useEffect(() => {
    const checkAndMarkSeen = () => {
      if (!document.hasFocus()) return;
      const unseenIds = messages
        .filter((m) => m.recipient === role && m.seenAt === null)
        .map((m) => m.id);
      if (unseenIds.length > 0) {
        void markUnseenAsSeen(unseenIds);
      }
    };

    const handleFocus = () => {
      void fetchMessages();
      checkAndMarkSeen();
    };

    checkAndMarkSeen();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [fetchMessages, markUnseenAsSeen, messages, role]);

  // Exit-delete hook: Tauri CloseRequested + browser beforeunload fallback
  useEffect(() => {
    let unlistenTauri: (() => void) | null = null;

    if (isTauriRuntime()) {
      void (async () => {
        try {
          const { getCurrentWindow } = await import("@tauri-apps/api/window");
          const appWindow = getCurrentWindow();
          unlistenTauri = await appWindow.onCloseRequested(async (event) => {
            event.preventDefault();
            await Promise.race([
              purgeSeenMessages(),
              new Promise((resolve) => setTimeout(resolve, 2000)),
            ]);
            setMessages([]);
            await appWindow.destroy();
          });
        } catch {
          // Ignore if window API unavailable
        }
      })();
    }

    const handleBeforeUnload = () => {
      const baseUrl = roomConfig.supabaseUrl.replace(/\/$/, "");
      const url = `${baseUrl}/rest/v1/messages?recipient=eq.${role}&seen_at=not.is.null`;
      void fetch(url, {
        method: "DELETE",
        keepalive: true,
        headers: {
          apikey: roomConfig.supabaseAnonKey,
          Authorization: `Bearer ${roomConfig.supabaseAnonKey}`,
          "x-room-secret": roomConfig.roomSecret,
        },
      });
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (unlistenTauri) unlistenTauri();
    };
  }, [purgeSeenMessages, role, roomConfig]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      setSending(true);
      setError(null);
      try {
        const { ciphertext, iv } = await encryptMessage(text, cryptoKey);
        const { data, error: insertErr } = await client
          .from("messages")
          .insert({
            sender: role,
            recipient: partnerRole,
            ciphertext,
            iv,
          })
          .select()
          .single();

        if (insertErr) {
          setError(`Mesaj gönderilemedi: ${insertErr.message}`);
          return;
        }

        if (data) {
          const newMsg = await decryptRow(data as EncryptedMessageRow);
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }

        broadcastSync();
      } catch {
        setError("Mesaj şifrelenirken bir hata oluştu.");
      } finally {
        setSending(false);
      }
    },
    [broadcastSync, client, cryptoKey, decryptRow, partnerRole, role]
  );

  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1500) return;
    lastTypingSentRef.current = now;
    void channelRef.current?.send({
      type: "broadcast",
      event: "typing",
      payload: { sender: role },
    });
  }, [role]);

  return {
    messages,
    loading,
    sending,
    error,
    partnerOnline,
    partnerTyping,
    sendMessage,
    purgeSeenMessages,
    notifyTyping,
    clearMessagesRam: () => setMessages([]),
  };
}
