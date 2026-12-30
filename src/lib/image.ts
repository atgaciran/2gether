import type { EncryptedImagePayload } from "./crypto";

const MAX_DIMENSION = 1280;
const TARGET_MAX_BYTES = 180 * 1024; // ~180 KB so E2EE payload stays WebSocket Broadcast friendly

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Görsel okunamadı."));
    };
    img.src = url;
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.floor((base64Len * 3) / 4);
}

function supportsWebp(): boolean {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return canvas.toDataURL("image/webp").startsWith("data:image/webp");
}

export async function compressImageForChat(
  file: File
): Promise<EncryptedImagePayload> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Yalnızca görsel dosyaları gönderilebilir.");
  }

  const img = await loadImage(file);
  const mimeType = supportsWebp() ? "image/webp" : "image/jpeg";

  let scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
  );
  let width = Math.max(1, Math.round(img.naturalWidth * scale));
  let height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Tarayıcı görsel sıkıştırmayı desteklemiyor.");
  }

  const renderAt = (w: number, h: number, quality: number) => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL(mimeType, quality);
    return { dataUrl, sizeBytes: estimateDataUrlBytes(dataUrl) };
  };

  let quality = 0.8;
  let result = renderAt(width, height, quality);

  // Iteratively lower quality, then dimensions if needed, to stay under TARGET_MAX_BYTES
  while (result.sizeBytes > TARGET_MAX_BYTES && quality > 0.35) {
    quality = Math.max(0.35, Number((quality - 0.12).toFixed(2)));
    result = renderAt(width, height, quality);
  }

  while (result.sizeBytes > TARGET_MAX_BYTES && Math.max(width, height) > 480) {
    width = Math.max(1, Math.round(width * 0.78));
    height = Math.max(1, Math.round(height * 0.78));
    result = renderAt(width, height, quality);
  }

  if (result.sizeBytes > 230 * 1024) {
    throw new Error("Görsel sıkıştırılamadı (boyut çok büyük). Daha küçük bir görsel seçin.");
  }

  return {
    dataUrl: result.dataUrl,
    mimeType,
    width,
    height,
    sizeBytes: result.sizeBytes,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}
