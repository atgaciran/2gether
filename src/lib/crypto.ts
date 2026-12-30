const PBKDF2_ITERATIONS = 310_000;
const ENCRYPTION_SALT_PREFIX = "2gether-e2ee-v1-salt";
const VERIFY_SALT_PREFIX = "2gether-verify-v1-salt";
const PBKDF2_HASH_PREFIX = "pbkdf2-v1:";

export interface EncryptedImagePayload {
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface ReplyReference {
  id: string;
  sender: "partner_a" | "partner_b";
  preview: string;
  hasImage?: boolean;
}

export interface MessageEnvelope {
  v: 2;
  text: string;
  image?: EncryptedImagePayload;
  replyTo?: ReplyReference;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildSalt(prefix: string, roomSecret = ""): Uint8Array<ArrayBuffer> {
  const combined = roomSecret ? `${prefix}:${roomSecret}` : prefix;
  const encoded = new TextEncoder().encode(combined);
  const buffer = new ArrayBuffer(encoded.byteLength);
  const bytes = new Uint8Array(buffer);
  bytes.set(encoded);
  return bytes;
}

export async function deriveEncryptionKey(
  passphrase: string,
  roomSecret = ""
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: buildSalt(ENCRYPTION_SALT_PREFIX, roomSecret),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptMessage(
  plaintext: string,
  key: CryptoKey
): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );

  return {
    ciphertext: toBase64(new Uint8Array(encrypted)),
    iv: toBase64(iv),
  };
}

export async function decryptMessage(
  ciphertext: string,
  iv: string,
  key: CryptoKey
): Promise<string> {
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    key,
    fromBase64(ciphertext)
  );

  return new TextDecoder().decode(decrypted);
}

export function encodeMessagePayload(payload: {
  text: string;
  image?: EncryptedImagePayload;
  replyTo?: ReplyReference;
}): string {
  const envelope: MessageEnvelope = {
    v: 2,
    text: payload.text,
    ...(payload.image ? { image: payload.image } : {}),
    ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
  };
  return JSON.stringify(envelope);
}

export function decodeMessagePayload(raw: string): {
  text: string;
  image?: EncryptedImagePayload;
  replyTo?: ReplyReference;
} {
  try {
    const parsed = JSON.parse(raw) as Partial<MessageEnvelope>;
    if (parsed && parsed.v === 2 && typeof parsed.text === "string") {
      return {
        text: parsed.text,
        image: parsed.image,
        replyTo: parsed.replyTo,
      };
    }
  } catch {
    // Legacy v1 plain-text message
  }
  return { text: raw };
}

/**
 * PBKDF2-based slow passphrase verifier (310,000 iterations) to resist offline brute-force.
 */
export async function hashPassphrase(
  passphrase: string,
  roomSecret = ""
): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: buildSalt(VERIFY_SALT_PREFIX, roomSecret),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return `${PBKDF2_HASH_PREFIX}${toBase64(new Uint8Array(bits))}`;
}

async function legacyHashPassphrase(passphrase: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`2gether-passphrase-verify:${passphrase}`)
  );
  return toBase64(new Uint8Array(digest));
}

export async function verifyPassphrase(
  passphrase: string,
  storedHash: string,
  roomSecret = ""
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (storedHash.startsWith(PBKDF2_HASH_PREFIX)) {
    const computed = await hashPassphrase(passphrase, roomSecret);
    return { valid: computed === storedHash, needsUpgrade: false };
  }

  const legacyComputed = await legacyHashPassphrase(passphrase);
  return { valid: legacyComputed === storedHash, needsUpgrade: true };
}

export function generateRandomPassphrase(byteLength = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
