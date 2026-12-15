export interface ParsedWebhookSignature {
  timestamp: number;
  v1: string;
}

export interface VerifyWebhookSignatureInput {
  /** Raw request body (unparsed string or bytes, exactly as received). */
  payload: string | Uint8Array;
  /** Value of the `x-busyhour-signature` header (`t=<unix>,v1=<hex>`). */
  signature: string;
  /** Endpoint signing secret (`whsec_...`). */
  secret: string;
  /** Max allowed age in seconds (default `300`). Set `0` to disable age check. */
  toleranceSeconds?: number;
  /** Override current time in Unix seconds (for deterministic tests). */
  nowSeconds?: number;
}

const DEFAULT_TOLERANCE_SECONDS = 300;
const encoder = new TextEncoder();

export function parseWebhookSignatureHeader(
  header: string
): ParsedWebhookSignature | null {
  let timestamp: number | undefined;
  let v1: string | undefined;

  for (const part of header.split(",")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = part.slice(0, eqIndex).trim();
    const value = part.slice(eqIndex + 1).trim();

    if (key === "t") {
      const parsed = Number(value);
      if (Number.isInteger(parsed) && parsed > 0) {
        timestamp = parsed;
      }
    } else if (key === "v1" && /^[0-9a-f]{64}$/i.test(value)) {
      v1 = value.toLowerCase();
    }
  }

  if (timestamp === undefined || v1 === undefined) {
    return null;
  }

  return { timestamp, v1 };
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Verify a BusyHour `x-busyhour-signature` header (`t=<unix>,v1=<hex>`) using
 * Web Crypto HMAC-SHA256 over `<t>.<rawBody>`.
 */
export async function verifyWebhookSignature(
  input: VerifyWebhookSignatureInput
): Promise<boolean> {
  const parsed = parseWebhookSignatureHeader(input.signature);
  if (!parsed) return false;

  const tolerance = input.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
  if (tolerance > 0) {
    const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
    if (Math.abs(now - parsed.timestamp) > tolerance) {
      return false;
    }
  }

  const rawBody =
    typeof input.payload === "string"
      ? input.payload
      : new TextDecoder().decode(input.payload);

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(input.secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${parsed.timestamp}.${rawBody}`)
  );

  return timingSafeEqual(new Uint8Array(mac), hexToBytes(parsed.v1));
}
