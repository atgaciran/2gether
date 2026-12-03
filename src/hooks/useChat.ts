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
  /** True when delivered directly over WebSocket Broadcast (never written to Postgres) */
  ephemeralDirect: boolean;
}

interface DirectBroadcastPayload {
  id: string;
  sender: PartnerRole;
  recipient: PartnerRole;
  ciphertext: string;
  iv: string;
  created_at: string;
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
  const partnerOnlineRef = useRef(false);
  const messagesRef = useRef<DecryptedMessage[]>([]);
  const pendingAcksRef = useRef<Map<string, number>>(new Map());
  const typingTimeoutRef = useRef<number | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    partnerOnlineRef.current = partnerOnline;
  }, [partnerOnline]);

  const decryptRow = useCallback(
    async (
      row: EncryptedMessageRow,
      ephemeralDirect = false
    ): Promise<DecryptedMessage> => {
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
          ephemeralDirect,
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
          ephemeralDirect,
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
    const decryptedDb = await Promise.all(
      rows.map((r) => decryptRow(r, false))
    );
    const dbIds = new Set(decryptedDb.map((m) => m.id));

    // Preserve RAM-only direct WebSocket messages alongside DB messages
    setMessages((prev) => {
      const directOnly = prev.filter(
        (m) => m.ephemeralDirect && !dbIds.has(m.id)
      );
      return [...decryptedDb, ...directOnly].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
    setError(null);
  }, [client, decryptRow]);

  // Hard-delete ALL seen messages (both incoming seen by me & outgoing seen by partner)
  const purgeSeenMessages = useCallback(async () => {
    const allSeen = messagesRef.current.filter((m) => m.seenAt !== null);
    const directIds = allSeen
      .filter((m) => m.ephemeralDirect)
      .map((m) => m.id);
    const hasDbSeen = allSeen.some((m) => !m.ephemeralDirect);

    if (directIds.length > 0) {
      setMessages((prev) => prev.filter((m) => !directIds.includes(m.id)));
      void channelRef.current?.send({
        type: "broadcast",
        event: "direct_burned",
        payload: { ids: directIds },
      });
    }

    if (hasDbSeen) {
      try {
        await client.from("messages").delete().not("seen_at", "is", null);

        setMessages((prev) => prev.filter((m) => m.seenAt === null));
        broadcastSync();
      } catch {
        // Best-effort cleanup
      }
    }
  }, [broadcastSync, client]);

  const markUnseenAsSeen = useCallback(
    async (unseen: DecryptedMessage[]) => {
      if (unseen.length === 0) return;
      const now = new Date().toISOString();

      const directIds = unseen
        .filter((m) => m.ephemeralDirect)
        .map((m) => m.id);
      const dbIds = unseen.filter((m) => !m.ephemeralDirect).map((m) => m.id);

      // 1. Zero-HTTP seen receipt for direct WebSocket messages
      if (directIds.length > 0) {
        setMessages((prev) =>
          prev.map((m) => (directIds.includes(m.id) ? { ...m, seenAt: now } : m))
        );
        void channelRef.current?.send({
          type: "broadcast",
          event: "direct_seen",
          payload: { ids: directIds, seenAt: now },
        });
      }

      // 2. DB seen receipt for offline-queued messages
      if (dbIds.length > 0) {
        const { error: updateErr } = await client
          .from("messages")
          .update({ seen_at: now })
          .in("id", dbIds)
          .eq("recipient", role)
          .is("seen_at", null);

        if (!updateErr) {
          setMessages((prev) =>
            prev.map((m) => (dbIds.includes(m.id) ? { ...m, seenAt: now } : m))
          );
          broadcastSync();
        }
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

      // 1. Startup safety net: remove any DB seen messages left over from an abrupt crash
      await client.from("messages").delete().not("seen_at", "is", null);

      if (!active) return;

      // 2. Fetch any offline-queued messages via PostgREST (uses x-room-secret header)
      await fetchMessages();
      if (!active) return;
      setLoading(false);

      // 3. Subscribe to secret-derived Broadcast & Presence channel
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
        // Direct Zero-DB encrypted message received over WebSocket
        .on("broadcast", { event: "direct_msg" }, async ({ payload }) => {
          const msgPayload = payload as DirectBroadcastPayload | undefined;
          if (!msgPayload || msgPayload.recipient !== role) return;

          // Immediately send delivery ACK so sender skips DB fallback
          void channel.send({
            type: "broadcast",
            event: "direct_ack",
            payload: { id: msgPayload.id },
          });

          const decrypted = await decryptRow(
            {
              id: msgPayload.id,
              sender: msgPayload.sender,
              recipient: msgPayload.recipient,
              ciphertext: msgPayload.ciphertext,
              iv: msgPayload.iv,
              created_at: msgPayload.created_at,
              seen_at: null,
            },
            true
          );

          setMessages((prev) => {
            if (prev.some((m) => m.id === decrypted.id)) return prev;
            return [...prev, decrypted];
          });
        })
        // Partner confirmed receipt of our direct WebSocket message -> cancel DB fallback
        .on("broadcast", { event: "direct_ack" }, ({ payload }) => {
          const id = (payload as { id?: string } | undefined)?.id;
          if (!id) return;
          const timer = pendingAcksRef.current.get(id);
          if (timer !== undefined) {
            window.clearTimeout(timer);
            pendingAcksRef.current.delete(id);
          }
        })
        // Partner saw our direct WebSocket message -> show double checkmark (zero HTTP)
        .on("broadcast", { event: "direct_seen" }, ({ payload }) => {
          const data = payload as
            | { ids?: string[]; seenAt?: string }
            | undefined;
          if (!data?.ids?.length || !data.seenAt) return;
          const { ids, seenAt } = data;
          setMessages((prev) =>
            prev.map((m) => (ids.includes(m.id) ? { ...m, seenAt } : m))
          );
        })
        // Partner burned/cleared direct messages -> remove from our RAM too
        .on("broadcast", { event: "direct_burned" }, ({ payload }) => {
          const ids = (payload as { ids?: string[] } | undefined)?.ids;
          if (!ids?.length) return;
          setMessages((prev) => prev.filter((m) => !ids.includes(m.id)));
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
      for (const timer of pendingAcksRef.current.values()) {
        window.clearTimeout(timer);
      }
      pendingAcksRef.current.clear();
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
      if (activeChannel) {
        void client.removeChannel(activeChannel);
      }
      channelRef.current = null;
    };
  }, [client, decryptRow, fetchMessages, partnerRole, role, roomConfig.roomSecret]);

  // Mark incoming messages as seen whenever window is focused
  useEffect(() => {
    const checkAndMarkSeen = () => {
      if (!document.hasFocus()) return;
      const unseen = messages.filter(
        (m) => m.recipient === role && m.seenAt === null
      );
      if (unseen.length > 0) {
        void markUnseenAsSeen(unseen);
      }
    };

    const handleFocus = () => {
      checkAndMarkSeen();
    };

    checkAndMarkSeen();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [markUnseenAsSeen, messages, role]);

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
      // Only send HTTP DELETE if there are actually DB-persisted seen messages
      const hasDbSeen = messagesRef.current.some(
        (m) => m.seenAt !== null && !m.ephemeralDirect
      );
      if (!hasDbSeen) return;

      const baseUrl = roomConfig.supabaseUrl.replace(/\/$/, "");
      const url = `${baseUrl}/rest/v1/messages?seen_at=not.is.null`;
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
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();

        // MODE 1: Partner is online -> Direct WebSocket Broadcast (Zero HTTP, Zero DB!)
        if (partnerOnlineRef.current && channelRef.current) {
          const localMsg: DecryptedMessage = {
            id,
            sender: role,
            recipient: partnerRole,
            text,
            decryptionFailed: false,
            createdAt,
            seenAt: null,
            ephemeralDirect: true,
          };

          setMessages((prev) => [...prev, localMsg]);

          const payload: DirectBroadcastPayload = {
            id,
            sender: role,
            recipient: partnerRole,
            ciphertext,
            iv,
            created_at: createdAt,
          };

          void channelRef.current.send({
            type: "broadcast",
            event: "direct_msg",
            payload,
          });

          // Safety net: if partner fails to ACK within 1.8s (e.g. sudden disconnect),
          // fall back to storing the encrypted message in Postgres so it isn't lost.
          const fallbackTimer = window.setTimeout(() => {
            pendingAcksRef.current.delete(id);
            void (async () => {
              const { error: fallbackErr } = await client
                .from("messages")
                .insert({
                  id,
                  sender: role,
                  recipient: partnerRole,
                  ciphertext,
                  iv,
                });
              if (!fallbackErr) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === id ? { ...m, ephemeralDirect: false } : m
                  )
                );
                broadcastSync();
              }
            })();
          }, 1800);

          pendingAcksRef.current.set(id, fallbackTimer);
          return;
        }

        // MODE 2: Partner is offline -> Store encrypted in Postgres queue
        const { data, error: insertErr } = await client
          .from("messages")
          .insert({
            id,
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
          const newMsg = await decryptRow(data as EncryptedMessageRow, false);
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
