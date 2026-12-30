import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Palette, RotateCcw } from "lucide-react";
import {
  deriveEncryptionKey,
  hashPassphrase,
  verifyPassphrase,
} from "../lib/crypto";
import type { PartnerRole } from "../lib/supabase";
import { BrandLogo } from "./BrandLogo";
import { FloatingInput } from "./FloatingInput";

interface LockScreenProps {
  role: PartnerRole;
  passphraseHash: string | null;
  roomSecret: string;
  reason?: string | null;
  onOpenThemes: () => void;
  onUnlock: (cryptoKey: CryptoKey, upgradedHash?: string) => void;
  onResetDevice: () => void;
}

export function LockScreen({
  role,
  passphraseHash,
  roomSecret,
  reason,
  onOpenThemes,
  onUnlock,
  onResetDevice,
}: LockScreenProps) {
  const [passphrase, setPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmed = passphrase.trim();
    if (trimmed.length < 6) {
      setError("Ortak şifreleme parolasını girin.");
      return;
    }

    setSubmitting(true);
    try {
      let upgradedHash: string | undefined;
      if (passphraseHash) {
        const result = await verifyPassphrase(
          trimmed,
          passphraseHash,
          roomSecret
        );
        if (!result.valid) {
          setError("Ortak şifreleme parolası hatalı.");
          return;
        }
        if (result.needsUpgrade) {
          upgradedHash = await hashPassphrase(trimmed, roomSecret);
        }
      }

      const key = await deriveEncryptionKey(trimmed, roomSecret);
      onUnlock(key, upgradedHash);
    } catch {
      setError("Şifreleme anahtarı oluşturulamadı.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="flex h-full items-center justify-center p-6"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-primary)" }}
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-sm space-y-5 rounded-2xl border p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <button
          type="button"
          onClick={onOpenThemes}
          title="Tema Stüdyosu"
          className="absolute right-4 top-4 cursor-pointer rounded-lg border p-2 transition hover:opacity-85"
          style={{
            backgroundColor: "var(--bg-input)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-primary)",
          }}
          aria-label="Tema Stüdyosunu aç"
        >
          <Palette className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <BrandLogo className="h-7 w-7" />
          </div>
          <h1 className="text-lg font-semibold">2gether Kilitli</h1>
          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
            {role === "partner_a" ? "Partner A" : "Partner B"} oturumunu açmak
            için parolanı gir
          </p>
          {reason && (
            <div
              className="mt-2.5 rounded-lg border px-3 py-1.5 text-[11px]"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-muted)",
              }}
            >
              {reason}
            </div>
          )}
        </div>

        <FloatingInput
          type={showPassphrase ? "text" : "password"}
          label="Ortak Şifreleme Parolası (E2EE)"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          autoFocus
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassphrase((v) => !v)}
              className="flex cursor-pointer items-center"
              style={{ color: "var(--text-muted)" }}
              aria-label="Parolayı göster/gizle"
            >
              {showPassphrase ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
        />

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
          {submitting ? "Açılıyor..." : "Kilidi Aç"}
        </button>

        <button
          type="button"
          onClick={onResetDevice}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-xs transition hover:underline"
          style={{ color: "var(--text-muted)" }}
        >
          <RotateCcw className="h-3 w-3" />
          Cihaz kurulumunu sıfırla
        </button>
      </form>
    </div>
  );
}
