/**
 * Signed HTTP-only session tokens (Edge + Node compatible via Web Crypto).
 */

export const SESSION_COOKIE = "sa_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    process.env.MANUAL_SUPABASE_SERVICE_ROLE?.trim() ||
    "super-admin-auth-dev-secret"
  );
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]!);
  // Edge-safe (no Node Buffer)
  const b64 = btoa(binary);
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const raw = atob(b64 + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signPayload(payload: string): Promise<string> {
  const key = await hmacKey();
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return toBase64Url(sig);
}

async function verifySignature(
  payload: string,
  signature: string
): Promise<boolean> {
  const key = await hmacKey();
  const sigBytes = fromBase64Url(signature);
  const sigCopy = new Uint8Array(sigBytes.byteLength);
  sigCopy.set(sigBytes);
  return crypto.subtle.verify(
    "HMAC",
    key,
    sigCopy,
    new TextEncoder().encode(payload)
  );
}

export type SessionPayload = {
  email: string;
  exp: number;
};

export async function createSessionToken(email: string): Promise<string> {
  const payload: SessionPayload = {
    email: email.trim().toLowerCase(),
    exp: Date.now() + SESSION_MAX_AGE_SEC * 1000,
  };
  const body = toBase64Url(
    new TextEncoder().encode(JSON.stringify(payload))
  );
  const sig = await signPayload(body);
  return `${body}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  try {
    const ok = await verifySignature(body, sig);
    if (!ok) return null;

    const json = new TextDecoder().decode(fromBase64Url(body));
    const data = JSON.parse(json) as SessionPayload;
    if (!data?.email || typeof data.exp !== "number") return null;
    if (Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAge = SESSION_MAX_AGE_SEC) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
