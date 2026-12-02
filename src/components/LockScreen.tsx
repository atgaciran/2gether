import { useState, type FormEvent } from "react";
import { KeyRound, Lock, RotateCcw } from "lucide-react";
import { deriveEncryptionKey, hashPin } from "../lib/crypto";
import type { PartnerRole } from "../lib/supabase";

interface LockScreenProps {
  role: PartnerRole;
  pinHash: string | null;
  reason?: string | null;
  onUnlock: (cryptoKey: CryptoKey) => void;
  onResetDevice: () => void;
}

export function LockScreen({
  role,
  pinHash,
  reason,
  onUnlock,
  onResetDevice,
}: LockScreenProps) {
  const [pin, setPin] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (pinHash) {
      const enteredHash = await hashPin(pin.trim());
      if (enteredHash !== pinHash) {
        setError("Uygulama giriş şifresi hatalı.");
        return;
      }
    }

    if (passphrase.trim().length < 6) {
      setError("Ortak şifreleme parolasını girin.");
      return;
    }

    setSubmitting(true);
    try {
      const key = await deriveEncryptionKey(passphrase.trim());
      onUnlock(key);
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
        className="w-full max-w-sm space-y-5 rounded-2xl border p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: "var(--accent)", color: "#ffffff" }}
          >
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold">2gether Kilitli</h1>
          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
            {role === "partner_a" ? "Partner A" : "Partner B"} oturumunu açmak
            için bilgilerini gir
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

        {pinHash && (
          <div className="space-y-1.5">
            <label
              className="text-xs font-medium"
              style={{ color: "var(--text-muted)" }}
            >
              Uygulama Şifresi / PIN
            </label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Giriş şifreniz"
              autoFocus
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-subtle)",
              }}
              required
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: "var(--text-muted)" }}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Ortak Şifreleme Parolası (E2EE)
          </label>
          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder="Ortak gizli parola"
            autoFocus={!pinHash}
            className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: "var(--border-subtle)",
            }}
            required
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
