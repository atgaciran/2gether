import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  Check,
  CheckCheck,
  Clock,
  Copy,
  Eraser,
  ImagePlus,
  Lock,
  Palette,
  RefreshCw,
  Reply,
  Send,
  Smile,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import { useChat, type DecryptedMessage } from "../hooks/useChat";
import type { EncryptedImagePayload, ReplyReference } from "../lib/crypto";
import { compressImageForChat, formatBytes } from "../lib/image";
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

function partnerLabel(role: PartnerRole): string {
  return role === "partner_a" ? "Partner A" : "Partner B";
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
    connectionStatus,
    sendMessage,
    deleteMessage,
    purgeSeenMessages,
    notifyTyping,
    reconnect,
    clearMessagesRam,
  } = useChat({ roomConfig, role, cryptoKey });

  const [draft, setDraft] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [pendingImage, setPendingImage] =
    useState<EncryptedImagePayload | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ReplyReference | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] =
    useState<EncryptedImagePayload | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragCounterRef = useRef(0);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [draft, resizeTextarea]);

  const handleLockAndPurge = useCallback(
    async (reason?: string) => {
      await purgeSeenMessages();
      clearMessagesRam();
      onLock(reason);
    },
    [clearMessagesRam, onLock, purgeSeenMessages]
  );

  // Global quick-lock shortcut: Ctrl+L -> full purge + RAM clear + lock
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        void handleLockAndPurge();
      } else if (e.key === "Escape" && lightboxImage) {
        setLightboxImage(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleLockAndPurge, lightboxImage]);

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

  async function processImageFile(file: File) {
    setLocalError(null);
    setImageProcessing(true);
    try {
      const compressed = await compressImageForChat(file);
      setPendingImage(compressed);
      textareaRef.current?.focus();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Görsel işlenirken hata oluştu."
      );
    } finally {
      setImageProcessing(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      void processImageFile(file);
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void processImageFile(file);
          return;
        }
      }
    }
  }

  function handleDragEnter(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragCounterRef.current += 1;
    if (e.dataTransfer?.types?.includes("Files")) {
      setIsDragging(true);
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      void processImageFile(file);
    } else if (file) {
      setLocalError("Yalnızca görsel dosyaları gönderilebilir.");
    }
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, partnerTyping]);

  async function handleSend(e?: FormEvent) {
    e?.preventDefault();
    if ((!draft.trim() && !pendingImage) || sending || imageProcessing) return;

    setLocalError(null);
    const ok = await sendMessage({
      text: draft,
      image: pendingImage ?? undefined,
      replyTo: replyTo ?? undefined,
    });

    if (ok) {
      setDraft("");
      setPendingImage(null);
      setReplyTo(null);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  function handleStartReply(msg: DecryptedMessage) {
    const snippet = msg.text.trim()
      ? msg.text.trim().slice(0, 90)
      : msg.image
        ? "Fotoğraf"
        : "";
    setReplyTo({
      id: msg.id,
      sender: msg.sender,
      preview: snippet,
      hasImage: Boolean(msg.image),
    });
    textareaRef.current?.focus();
  }

  function handleCopyMessage(msg: DecryptedMessage) {
    if (!msg.text.trim()) return;
    void navigator.clipboard.writeText(msg.text);
    setCopiedId(msg.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === msg.id ? null : prev));
    }, 1500);
  }

  function handleJumpToMessage(id: string) {
    const el = messageRefs.current.get(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedId(id);
    window.setTimeout(() => {
      setHighlightedId((prev) => (prev === id ? null : prev));
    }, 1400);
  }

  // AFK / Idle Auto-Lock timer
  useEffect(() => {
    if (autoLockMinutes <= 0) return;

    const timeoutMs = autoLockMinutes * 60 * 1000;
    let timerId: number | null = null;

    const resetTimer = () => {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        void handleLockAndPurge(
          `${autoLockMinutes} dakika hareketsizlik nedeniyle otomatik kilitlendi.`
        );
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
  }, [autoLockMinutes, handleLockAndPurge]);

  const seenCount = messages.filter((m) => m.seenAt !== null).length;
  const activeError = localError || error;
  const otherPartnerName = partnerLabel(
    role === "partner_a" ? "partner_b" : "partner_a"
  );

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
      className="relative flex h-full flex-col"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-primary)" }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag-and-drop overlay */}
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-xs">
          <div
            className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-8 py-6 text-center"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--accent)",
            }}
          >
            <ImagePlus className="h-8 w-8" style={{ color: "var(--accent)" }} />
            <p className="text-sm font-semibold">Şifreli görsel göndermek için bırak</p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Görsel cihazında sıkıştırılıp uçtan uca şifrelenir
            </p>
          </div>
        </div>
      )}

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
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 ${
                partnerOnline ? "bg-emerald-400" : "bg-zinc-500"
              }`}
              style={{ borderColor: "var(--bg-surface)" }}
              title={`${otherPartnerName} ${partnerOnline ? "çevrimiçi" : "çevrimdışı"}`}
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
                {partnerLabel(role)}
              </span>
              {connectionStatus !== "connected" && (
                <button
                  type="button"
                  onClick={reconnect}
                  title="Yeniden bağlan"
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition hover:opacity-85"
                  style={{
                    backgroundColor:
                      connectionStatus === "disconnected"
                        ? "rgba(239, 68, 68, 0.15)"
                        : "rgba(245, 158, 11, 0.15)",
                    color:
                      connectionStatus === "disconnected"
                        ? "#f87171"
                        : "#fbbf24",
                  }}
                >
                  {connectionStatus === "disconnected" ? (
                    <WifiOff className="h-2.5 w-2.5" />
                  ) : (
                    <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                  )}
                  {connectionStatus === "connecting"
                    ? "Bağlanıyor"
                    : connectionStatus === "reconnecting"
                      ? "Yeniden bağlanıyor"
                      : "Bağlantı koptu"}
                </button>
              )}
            </div>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {otherPartnerName} {partnerOnline ? "çevrimiçi" : "çevrimdışı"}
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
      {activeError && (
        <div className="flex items-center justify-between gap-2 border-b border-red-500/30 bg-red-500/10 px-5 py-2 text-xs text-red-400">
          <span>{activeError}</span>
          <div className="flex items-center gap-2">
            {(draft.trim() || pendingImage) && error && (
              <button
                type="button"
                onClick={() => void handleSend()}
                className="cursor-pointer rounded bg-red-500/20 px-2 py-0.5 text-[11px] font-medium text-red-200 transition hover:bg-red-500/30"
              >
                Tekrar dene
              </button>
            )}
            {localError && (
              <button
                type="button"
                onClick={() => setLocalError(null)}
                className="cursor-pointer opacity-75 hover:opacity-100"
                aria-label="Hatayı kapat"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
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
                ref={(el) => {
                  if (el) messageRefs.current.set(msg.id, el);
                  else messageRefs.current.delete(msg.id);
                }}
                className={`group flex items-center gap-1.5 ${
                  isMine ? "justify-end" : "justify-start"
                }`}
              >
                {/* Hover actions (left of my messages) */}
                {isMine && !msg.decryptionFailed && (
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleStartReply(msg)}
                      title="Yanıtla"
                      className="cursor-pointer rounded-md p-1 transition hover:bg-white/10"
                      style={{ color: "var(--text-muted)" }}
                      aria-label="Yanıtla"
                    >
                      <Reply className="h-3.5 w-3.5" />
                    </button>
                    {msg.text.trim() && (
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        title="Kopyala"
                        className="cursor-pointer rounded-md p-1 transition hover:bg-white/10"
                        style={{
                          color:
                            copiedId === msg.id
                              ? "#34d399"
                              : "var(--text-muted)",
                        }}
                        aria-label="Kopyala"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteMessage(msg)}
                      title="İki taraftan anında sil"
                      className="cursor-pointer rounded-md p-1 text-red-400/80 transition hover:bg-red-500/15 hover:text-red-400"
                      aria-label="Mesajı sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div
                  className={`max-w-[78%] shadow-xs transition-all ${bubblePaddingClass}`}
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
                    border:
                      highlightedId === msg.id
                        ? "1.5px solid var(--accent)"
                        : isOutlined
                          ? `1.5px solid ${bubbleColor}`
                          : "1px solid transparent",
                    boxShadow:
                      highlightedId === msg.id
                        ? "0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent)"
                        : undefined,
                    opacity: msg.decryptionFailed ? 0.7 : 1,
                  }}
                >
                  {/* Quoted Reply Block */}
                  {msg.replyTo && (
                    <button
                      type="button"
                      onClick={() => handleJumpToMessage(msg.replyTo!.id)}
                      className="mb-1.5 block w-full cursor-pointer rounded-lg border-l-2 bg-black/20 px-2.5 py-1.5 text-left text-xs transition hover:bg-black/30"
                      style={{ borderLeftColor: "var(--accent)" }}
                    >
                      <div className="text-[10px] font-semibold opacity-90">
                        {partnerLabel(msg.replyTo.sender)}
                      </div>
                      <div className="truncate text-[11px] opacity-80">
                        {msg.replyTo.hasImage && !msg.replyTo.preview
                          ? "📷 Fotoğraf"
                          : msg.replyTo.hasImage
                            ? `📷 ${msg.replyTo.preview}`
                            : msg.replyTo.preview}
                      </div>
                    </button>
                  )}

                  {/* Encrypted Image */}
                  {msg.image && (
                    <button
                      type="button"
                      onClick={() => setLightboxImage(msg.image!)}
                      className="mb-1.5 block cursor-zoom-in overflow-hidden rounded-lg"
                      title="Büyütmek için tıkla"
                    >
                      <img
                        src={msg.image.dataUrl}
                        alt="Şifreli görsel"
                        className="max-h-64 max-w-full rounded-lg object-contain"
                      />
                    </button>
                  )}

                  {msg.text && (
                    <p className="whitespace-pre-wrap break-words leading-relaxed">
                      {msg.text}
                    </p>
                  )}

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

                {/* Hover actions (right of partner messages) */}
                {!isMine && !msg.decryptionFailed && (
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleStartReply(msg)}
                      title="Yanıtla"
                      className="cursor-pointer rounded-md p-1 transition hover:bg-white/10"
                      style={{ color: "var(--text-muted)" }}
                      aria-label="Yanıtla"
                    >
                      <Reply className="h-3.5 w-3.5" />
                    </button>
                    {msg.text.trim() && (
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        title="Kopyala"
                        className="cursor-pointer rounded-md p-1 transition hover:bg-white/10"
                        style={{
                          color:
                            copiedId === msg.id
                              ? "#34d399"
                              : "var(--text-muted)",
                        }}
                        aria-label="Kopyala"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteMessage(msg)}
                      title="İki taraftan anında sil"
                      className="cursor-pointer rounded-md p-1 text-red-400/80 transition hover:bg-red-500/15 hover:text-red-400"
                      aria-label="Mesajı sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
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

      {/* Reply / Image Staging Bar */}
      {(replyTo || pendingImage) && (
        <div
          className="space-y-2 border-t px-4 py-2.5"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {replyTo && (
            <div
              className="flex items-center justify-between gap-2 rounded-lg border-l-2 px-3 py-1.5 text-xs"
              style={{
                backgroundColor: "var(--bg-input)",
                borderLeftColor: "var(--accent)",
              }}
            >
              <div className="min-w-0">
                <div
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--accent)" }}
                >
                  {partnerLabel(replyTo.sender)} mesajına yanıt
                </div>
                <div
                  className="truncate text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {replyTo.hasImage && !replyTo.preview
                    ? "📷 Fotoğraf"
                    : replyTo.hasImage
                      ? `📷 ${replyTo.preview}`
                      : replyTo.preview}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="cursor-pointer rounded p-1 transition hover:bg-white/10"
                style={{ color: "var(--text-muted)" }}
                aria-label="Yanıtı iptal et"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {pendingImage && (
            <div
              className="flex items-center justify-between gap-3 rounded-lg border px-2.5 py-2"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center gap-2.5">
                <img
                  src={pendingImage.dataUrl}
                  alt="Gönderilecek görsel"
                  className="h-12 w-12 rounded-md object-cover"
                />
                <div className="text-xs">
                  <div className="font-medium">Şifreli görsel hazır</div>
                  <div
                    className="text-[11px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {pendingImage.width}×{pendingImage.height} ·{" "}
                    {formatBytes(pendingImage.sizeBytes)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                className="cursor-pointer rounded p-1 transition hover:bg-white/10"
                style={{ color: "var(--text-muted)" }}
                aria-label="Görseli kaldır"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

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

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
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

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={imageProcessing}
          title="Şifreli görsel ekle (veya Ctrl+V ile yapıştır)"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
          style={{
            backgroundColor: pendingImage ? "var(--accent)" : "var(--bg-input)",
            color: pendingImage ? "#ffffff" : "var(--text-primary)",
            borderColor: pendingImage ? "var(--accent)" : "var(--border-subtle)",
          }}
          aria-label="Görsel ekle"
        >
          <ImagePlus className="h-5 w-5" />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            notifyTyping();
          }}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          placeholder={
            imageProcessing
              ? "Görsel sıkıştırılıyor..."
              : "Mesaj (Enter gönderir, Shift+Enter yeni satır)"
          }
          className="max-h-32 flex-1 resize-none overflow-y-auto rounded-xl border px-3.5 py-2.5 outline-none"
          style={{
            fontSize: "var(--chat-font-size)",
            backgroundColor: "var(--bg-input)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-primary)",
          }}
        />
        <button
          type="submit"
          disabled={
            sending || imageProcessing || (!draft.trim() && !pendingImage)
          }
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          style={{ backgroundColor: "var(--accent)" }}
          aria-label="Gönder"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Full-screen Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute right-5 top-5 cursor-pointer rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImage.dataUrl}
            alt="Şifreli görsel önizleme"
            className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
