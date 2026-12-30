import { useState, type FormEvent } from "react";
import { Check, Copy, Dices, Eye, EyeOff, Palette, User } from "lucide-react";
import {
  deriveEncryptionKey,
  generateRandomPassphrase,
  hashPassphrase,
} from "../lib/crypto";
import type { PartnerRole } from "../lib/supabase";
import { BrandLogo } from "./BrandLogo";
import { FloatingInput } from "./FloatingInput";

interface OnboardingScreenProps {
  roomSecret: string;
  onOpenThemes: () => void;
  onSelectRole?: (role: PartnerRole) => void;
  onComplete: (result: {
    role: PartnerRole;
    passphraseHash: string;
    cryptoKey: CryptoKey;
  }) => void;
}

export function OnboardingScreen({
  roomSecret,
  onOpenThemes,
  onSelectRole,
  onComplete,
}: OnboardingScreenProps) {
  const [role, setRole] = useState<PartnerRole>("partner_a");
  const [passphrase, setPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [copied, setCopied] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (passphrase.trim().length < 6) {
      setError("Ortak şifreleme parolası en az 6 karakter olmalıdır.");
      return;
    }

    setSubmitting(true);
    try {
      const trimmed = passphrase.trim();
      const [cryptoKey, passphraseHash] = await Promise.all([
        deriveEncryptionKey(trimmed, roomSecret),
        hashPassphrase(trimmed, roomSecret),
      ]);

      onComplete({
        role,
        passphraseHash,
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
              className="flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <BrandLogo className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">2gether</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenThemes}
            title="Tema Stüdyosu"
            className="cursor-pointer rounded-lg border p-2 transition hover:opacity-85"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
            aria-label="Tema Stüdyosunu aç"
          >
            <Palette className="h-4 w-4" />
          </button>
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
                onClick={() => {
                  setRole(opt.value);
                  onSelectRole?.(opt.value);
                }}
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

        {/* Shared E2EE Passphrase */}
        <div className="space-y-2">
          <FloatingInput
            type={showPassphrase ? "text" : "password"}
            label="Ortak Şifreleme Parolası (E2EE)"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            required
            className="pr-24"
            rightElement={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPassphrase(generateRandomPassphrase());
                    setCopied(false);
                  }}
                  title="Rastgele güçlü parola üret"
                  className="flex cursor-pointer items-center rounded p-1 transition hover:opacity-80"
                  style={{ color: "var(--text-muted)" }}
                  aria-label="Rastgele parola üret"
                >
                  <Dices className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={!passphrase.trim()}
                  onClick={() => {
                    if (!passphrase.trim()) return;
                    void navigator.clipboard.writeText(passphrase.trim());
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                  title="Parolayı kopyala"
                  className="flex cursor-pointer items-center rounded p-1 transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-35"
                  style={{ color: copied ? "#34d399" : "var(--text-muted)" }}
                  aria-label="Parolayı kopyala"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPassphrase((v) => !v)}
                  title={showPassphrase ? "Parolayı gizle" : "Parolayı göster"}
                  className="flex cursor-pointer items-center rounded p-1 transition hover:opacity-80"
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
            }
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
