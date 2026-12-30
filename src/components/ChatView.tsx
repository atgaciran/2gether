import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  Check,
  CheckCheck,
  Clock,
  Eraser,
  Lock,
  Palette,
  Send,
  Smile,
} from "lucide-react";
import { useChat } from "../hooks/useChat";
import type { PartnerRole, RoomConfig } from "../lib/supabase";
import type { ThemeAppearance } from "../theme/themes";
import { BrandLogo } from "./BrandLogo";
import { EmojiPicker } from "./EmojiPicker";

interface ChatViewProps {
  roomConfig: RoomConfig;
  role: PartnerRole;
  cryptoKey: CryptoKey;
  appearance: ThemeAppearance;
  autoLockMinutes: number;
  onChangeAutoLock: (minutes: number) => void;
  onOpenThemes: () => void;
  onLock: (reason?: string) => void;
}

const AUTO_LOCK_OPTIONS = [
  { value: 0, label: "AFK: Kapalı" },
  { value: 1, label: "AFK: 1 dk" },
  { value: 3, label: "AFK: 3 dk" },
  { value: 5, label: "AFK: 5 dk" },
  { value: 15, label: "AFK: 15 dk" },
  { value: 30, label: "AFK: 30 dk" },
];

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function ChatView({
  roomConfig,
  role,
  cryptoKey,
  appearance,
  autoLockMinutes,
  onChangeAutoLock,
  onOpenThemes,
  onLock,
}: ChatViewProps) {
  const {
    messages,
    loading,
    sending,
    error,
    partnerOnline,
    partnerTyping,
    sendMessage,
    purgeSeenMessages,
    notifyTyping,
    clearMessagesRam,
  } = useChat({ roomConfig, role, cryptoKey });

  const [draft, setDraft] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  function handleInsertEmoji(emoji: string) {
    const el = textareaRef.current;
    if (!el) {
      setDraft((prev) => prev + emoji);
      return;
    }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + emoji + draft.slice(end);
    setDraft(next);
    notifyTyping();
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, partnerTyping]);

  async function handleSend(e?: FormEvent) {
    e?.preventDefault();
    if (!draft.trim() || sending) return;
    const text = draft;
    setDraft("");
    await sendMessage(text);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  async function handleLockAndPurge(reason?: string) {
    await purgeSeenMessages();
    clearMessagesRam();
    onLock(reason);
  }

  // AFK / Idle Auto-Lock timer
  useEffect(() => {
    if (autoLockMinutes <= 0) return;

    const timeoutMs = autoLockMinutes * 60 * 1000;
    let timerId: number | null = null;

    const resetTimer = () => {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        void (async () => {
          await purgeSeenMessages();
          clearMessagesRam();
          onLock(
            `${autoLockMinutes} dakika hareketsizlik nedeniyle otomatik kilitlendi.`
          );
        })();
      }, timeoutMs);
    };

    const events: (keyof WindowEventMap)[] = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "wheel",
    ];

    resetTimer();
    for (const ev of events) {
      window.addEventListener(ev, resetTimer, { passive: true });
    }

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      for (const ev of events) {
        window.removeEventListener(ev, resetTimer);
      }
    };
  }, [autoLockMinutes, clearMessagesRam, onLock, purgeSeenMessages]);

  const seenCount = messages.filter((m) => m.seenAt !== null).length;

  const spacingClass =
    appearance.density === "compact"
      ? "space-y-1.5"
      : appearance.density === "spacious"
        ? "space-y-4"
        : "space-y-2.5";

  const bubblePaddingClass =
    appearance.density === "compact"
      ? "px-3 py-1.5"
      : appearance.density === "spacious"
        ? "px-4 py-3"
        : "px-3.5 py-2";

  return (
    <div
      className="flex h-full flex-col"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-primary)" }}
    >
      {/* Top Bar */}
      <header
        className="flex items-center justify-between border-b px-5 py-3.5"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <BrandLogo className="h-5 w-5" />
            </div>
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 ${partnerOnline ? "bg-emerald-400" : "bg-zinc-500"
                }`}
              style={{ borderColor: "var(--bg-surface)" }}
              title={`${role === "partner_a" ? "Partner B" : "Partner A"} ${partnerOnline ? "çevrimiçi" : "çevrimdışı"}`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold">2gether</h1>
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: "var(--bg-input)",
                  color: "var(--text-muted)",
                }}
              >
                {role === "partner_a" ? "Partner A" : "Partner B"}
              </span>
            </div>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {role === "partner_a" ? "Partner B" : "Partner A"}{" "}
              {partnerOnline ? "çevrimiçi" : "çevrimdışı"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-muted)",
            }}
            title="Hareketsizlik (AFK) otomatik kilit süresi"
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <select
              value={autoLockMinutes}
              onChange={(e) => onChangeAutoLock(Number(e.target.value))}
              className="cursor-pointer bg-transparent text-xs outline-none"
              style={{ color: "var(--text-primary)" }}
              aria-label="AFK otomatik kilit süresi"
            >
              {AUTO_LOCK_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => void purgeSeenMessages()}
            disabled={seenCount === 0}
            title="Görülen tüm mesajları şimdi kalıcı olarak sil"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <Eraser className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Temizle{seenCount > 0 ? ` (${seenCount})` : ""}
          </button>

          <button
            type="button"
            onClick={onOpenThemes}
            title="Tema Stüdyosu"
            className="cursor-pointer rounded-lg border p-2 transition hover:opacity-85"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <Palette className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void handleLockAndPurge()}
            title="Görülenleri sil ve kilitle (Ctrl+L)"
            className="cursor-pointer rounded-lg border p-2 transition hover:opacity-85"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <Lock className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="border-b border-red-500/30 bg-red-500/10 px-5 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Messages */}
      <main
        className={`chat-canvas flex-1 overflow-y-auto px-5 py-4 ${spacingClass}`}
      >
        {loading ? (
          <div
            className="flex h-full items-center justify-center text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            Şifreli oda yükleniyor...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div
              className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <BrandLogo className="h-7 w-7" />
            </div>
            <p className="text-sm font-medium">Burası sadece ikinize özel</p>
            <p
              className="mt-1 max-w-xs text-xs leading-relaxed"
              style={{ color: "var(--text-muted)" }}
            >
              Konuşmalarınız gizli kalır ve okuduktan sonra çıktığınızda iz
              bırakmadan silinir.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender === role;
            const radius = appearance.bubbleRadius;
            const tailRadius = Math.max(4, Math.round(radius * 0.25));

            const borderRadius =
              appearance.bubbleStyle === "classic"
                ? isMine
                  ? `${radius}px ${radius}px ${tailRadius}px ${radius}px`
                  : `${radius}px ${radius}px ${radius}px ${tailRadius}px`
                : `${radius}px`;

            const isOutlined = appearance.bubbleStyle === "outlined";
            const bubbleColor = isMine
              ? "var(--bubble-me-bg)"
              : "var(--bubble-partner-bg)";

            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[78%] shadow-xs ${bubblePaddingClass}`}
                  style={{
                    borderRadius,
                    fontSize: "var(--chat-font-size)",
                    backgroundColor: isOutlined
                      ? "color-mix(in srgb, var(--bg-surface) 78%, transparent)"
                      : bubbleColor,
                    color: isOutlined
                      ? "var(--text-primary)"
                      : isMine
                        ? "var(--bubble-me-text)"
                        : "var(--bubble-partner-text)",
                    border: isOutlined
                      ? `1.5px solid ${bubbleColor}`
                      : "1px solid transparent",
                    opacity: msg.decryptionFailed ? 0.7 : 1,
                  }}
                >
                  <p className="whitespace-pre-wrap break-words leading-relaxed">
                    {msg.text}
                  </p>
                  {appearance.showTimestamps && (
                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-75">
                      <span>{formatTime(msg.createdAt)}</span>
                      {isMine &&
                        (msg.seenAt ? (
                          <CheckCheck className="h-3 w-3" />
                        ) : (
                          <Check className="h-3 w-3" />
                        ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {partnerTyping && (
          <div className="flex justify-start">
            <div
              className="px-3.5 py-2 text-xs italic"
              style={{
                borderRadius: `${appearance.bubbleRadius}px`,
                backgroundColor: "var(--bubble-partner-bg)",
                color: "var(--text-muted)",
              }}
            >
              Yazıyor...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </main>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="relative flex items-end gap-2 border-t px-4 py-3"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <EmojiPicker
          open={emojiOpen}
          onSelect={handleInsertEmoji}
          onClose={() => setEmojiOpen(false)}
        />

        <button
          type="button"
          onClick={() => setEmojiOpen((v) => !v)}
          title="Emoji ekle"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition hover:opacity-85"
          style={{
            backgroundColor: emojiOpen ? "var(--accent)" : "var(--bg-input)",
            color: emojiOpen ? "#ffffff" : "var(--text-primary)",
            borderColor: emojiOpen ? "var(--accent)" : "var(--border-subtle)",
          }}
          aria-label="Emoji penceresini aç"
        >
          <Smile className="h-5 w-5" />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            notifyTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Mesaj (Enter gönderir)"
          className="max-h-32 flex-1 resize-none rounded-xl border px-3.5 py-2.5 outline-none"
          style={{
            fontSize: "var(--chat-font-size)",
            backgroundColor: "var(--bg-input)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-primary)",
          }}
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          style={{ backgroundColor: "var(--accent)" }}
          aria-label="Gönder"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
