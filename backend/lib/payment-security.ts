import {
  ALLOWED_PAYMENT_SCREENSHOT_MIMES,
  MAX_PAYMENT_SCREENSHOT_BYTES,
  MIN_PAYMENT_SCREENSHOT_BYTES,
} from "@frontend/lib/payment-config";

export type AllowedScreenshotMime = (typeof ALLOWED_PAYMENT_SCREENSHOT_MIMES)[number];

const UTR_REGEX = /^[A-Z0-9/_-]{6,40}$/;

/** Normalizes and validates a bank transaction reference / UTR number. */
export function normalizeAndValidateUtr(rawValue: unknown): string | null {
  if (typeof rawValue !== "string") return null;
  const normalized = rawValue.trim().toUpperCase();
  if (!UTR_REGEX.test(normalized)) return null;
  return normalized;
}

/** Detects true image MIME type from raw binary magic bytes rather than untrusted file headers. */
export function detectImageMimeFromBytes(bytes: Buffer): AllowedScreenshotMime | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

function sanitizeFileName(rawName?: string | null): string | null {
  if (!rawName) return null;
  const base = rawName.split(/[\\/]/).pop() || "";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return cleaned || null;
}

export async function validateScreenshotFile(
  file: Blob & { name?: string }
): Promise<
  | { ok: true; mimeType: AllowedScreenshotMime; fileName: string | null; dataUrl: string }
  | { ok: false; error: string }
> {
  if (file.size < MIN_PAYMENT_SCREENSHOT_BYTES) {
    return { ok: false, error: "Payment screenshot is empty or too small." };
  }

  if (file.size > MAX_PAYMENT_SCREENSHOT_BYTES) {
    return { ok: false, error: "Payment screenshot must be 2 MB or smaller." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length < MIN_PAYMENT_SCREENSHOT_BYTES || buffer.length > MAX_PAYMENT_SCREENSHOT_BYTES) {
    return { ok: false, error: "Payment screenshot size is out of allowed bounds (up to 2 MB)." };
  }

  const detectedMime = detectImageMimeFromBytes(buffer);
  if (!detectedMime || !ALLOWED_PAYMENT_SCREENSHOT_MIMES.includes(detectedMime)) {
    return {
      ok: false,
      error: "Only valid PNG, JPEG, or WebP image screenshots are accepted.",
    };
  }

  return {
    ok: true,
    mimeType: detectedMime,
    fileName: sanitizeFileName(file.name),
    dataUrl: `data:${detectedMime};base64,${buffer.toString("base64")}`,
  };
}

export function decodeScreenshotDataUrl(dataUrl: string, expectedMime: string): Buffer | null {
  const prefix = `data:${expectedMime};base64,`;
  if (!dataUrl.startsWith(prefix)) return null;
  const b64 = dataUrl.slice(prefix.length);
  if (!b64) return null;
  const buffer = Buffer.from(b64, "base64");
  const verifiedMime = detectImageMimeFromBytes(buffer);
  if (verifiedMime !== expectedMime) return null;
  return buffer;
}
