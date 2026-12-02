import { useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, User } from "lucide-react";
import { deriveEncryptionKey, hashPin } from "../lib/crypto";
import type { PartnerRole, RoomConfig } from "../lib/supabase";

interface OnboardingScreenProps {
  buildTimeConfig: RoomConfig | null;
  onComplete: (result: {
    role: PartnerRole;
    pinHash: string | null;
    runtimeRoomConfig: RoomConfig | null;
    cryptoKey: CryptoKey;
  }) => void;
}

export function OnboardingScreen({
  buildTimeConfig,
  onComplete,
}: OnboardingScreenProps) {
  const [role, setRole] = useState<PartnerRole>("partner_a");
  const [passphrase, setPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [pin, setPin] = useState("");

  // Used only when .env is not baked into the build (BYOS runtime fallback)
  const [supabaseUrl, setSupabaseUrl] = useState("");
  const [supabaseAnonKey, setSupabaseAnonKey] = useState("");
  const [roomSecret, setRoomSecret] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (passphrase.trim().length < 6) {
      setError("Ortak şifreleme parolası en az 6 karakter olmalıdır.");
      return;
    }

    let runtimeRoomConfig: RoomConfig | null = null;
    if (!buildTimeConfig) {
      if (
        !supabaseUrl.trim() ||
        !supabaseAnonKey.trim() ||
        !roomSecret.trim()
      ) {
        setError("Lütfen tüm Supabase bağlantı alanlarını doldurun.");
        return;
      }
      runtimeRoomConfig = {
        supabaseUrl: supabaseUrl.trim(),
        supabaseAnonKey: supabaseAnonKey.trim(),
        roomSecret: roomSecret.trim(),
      };
    }

    setSubmitting(true);
    try {
      const cryptoKey = await deriveEncryptionKey(passphrase.trim());
      const pinHash = pin.trim() ? await hashPin(pin.trim()) : null;

      onComplete({
        role,
        pinHash,
        runtimeRoomConfig,
        cryptoKey,
      });
    } catch {
      setError("Şifreleme anahtarı türetilemedi. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="flex h-full items-center justify-center overflow-y-auto p-6"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-primary)" }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-2xl border p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--accent)", color: "#ffffff" }}
            >
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">2gether Kurulum</h1>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Girişsiz, uçtan uca şifreli iki kişilik sohbet
              </p>
            </div>
          </div>

          {buildTimeConfig && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: "var(--bg-input)",
                color: "var(--text-muted)",
              }}
            >
              <ShieldCheck
                className="h-3.5 w-3.5"
                style={{ color: "var(--accent)" }}
              />
              .env Hazır
            </span>
          )}
        </div>

        {/* Role Selector */}
        <div className="space-y-2">
          <label
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            <User className="h-3.5 w-3.5" />
            Bu cihaz hangi kullanıcıya ait?
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { value: "partner_a", label: "Partner A" },
                { value: "partner_b", label: "Partner B" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRole(opt.value)}
                className="cursor-pointer rounded-xl border py-2.5 text-sm font-medium transition"
                style={{
                  backgroundColor:
                    role === opt.value ? "var(--accent)" : "var(--bg-input)",
                  color: role === opt.value ? "#ffffff" : "var(--text-primary)",
                  borderColor:
                    role === opt.value
                      ? "var(--accent)"
                      : "var(--border-subtle)",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Runtime BYOS Supabase fields (only if .env is not embedded) */}
        {!buildTimeConfig && (
          <div
            className="space-y-2.5 rounded-xl border p-3.5"
            style={{
              backgroundColor: "var(--bg-app)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div
              className="text-xs font-medium"
              style={{ color: "var(--text-muted)" }}
            >
              Supabase Bağlantı Bilgileri (BYOS)
            </div>
            <input
              type="url"
              placeholder="Supabase URL (https://xxxx.supabase.co)"
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
              required
            />
            <input
              type="password"
              placeholder="Supabase Anon Key"
              value={supabaseAnonKey}
              onChange={(e) => setSupabaseAnonKey(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
              required
            />
            <input
              type="password"
              placeholder="Room Secret (x-room-secret)"
              value={roomSecret}
              onChange={(e) => setRoomSecret(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
              required
            />
          </div>
        )}

        {/* Shared E2EE Passphrase */}
        <div className="space-y-1.5">
          <label
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Ortak Şifreleme Parolası (E2EE)
          </label>
          <div className="relative">
            <input
              type={showPassphrase ? "text" : "password"}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="İkinizin belirlediği gizli parola"
              className="w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm outline-none"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassphrase((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              aria-label="Parolayı göster/gizle"
            >
              {showPassphrase ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Bu parola asla diske veya sunucuya kaydedilmez; yalnızca RAM içinde
            mesajları şifrelemek için kullanılır.
          </p>
        </div>

        {/* Optional Local App PIN */}
        <div className="space-y-1.5">
          <label
            className="text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            Uygulama Giriş Şifresi / PIN (İsteğe bağlı)
          </label>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Boş bırakılabilir (örn. 4-8 karakter)"
            className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
            }}
          />
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full cursor-pointer rounded-xl py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: "var(--accent)" }}
        >
          {submitting ? "Anahtar Türetiliyor..." : "Sohbete Başla"}
        </button>
      </form>
    </div>
  );
}
