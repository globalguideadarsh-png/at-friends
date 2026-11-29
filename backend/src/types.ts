import { Env, SessionContext } from "../types";

const encoder = new TextEncoder();

const PBKDF2_MIN_ITERATIONS = 100000;
const PBKDF2_MAX_ITERATIONS = 100000;
const HEX_32_RE = /^[0-9a-f]{32}$/;
const HEX_64_RE = /^[0-9a-f]{64}$/;

function toHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function generateRandomHex(bytesLength = 32): string {
  const arr = new Uint8Array(bytesLength);
  crypto.getRandomValues(arr);
  return toHex(arr);
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return toHex(digest);
}

export async function hashSessionToken(rawToken: string, pepper: string): Promise<string> {
  return sha256Hex(`${pepper}:${rawToken}`);
}

export function validatePBKDF2Format(storedHash: string): {
  valid: boolean;
  iterations: number;
  saltHex: string;
  digestHex: string;
} {
  const invalid = { valid: false, iterations: 0, saltHex: "", digestHex: "" };
  if (typeof storedHash !== "string") return invalid;

  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return invalid;
  if (!/^\d+$/.test(parts[1])) return invalid;

  const iterations = Number(parts[1]);
  if (!Number.isSafeInteger(iterations) || iterations < PBKDF2_MIN_ITERATIONS || iterations > PBKDF2_MAX_ITERATIONS) {
    return invalid;
  }

  const saltHex = parts[2].toLowerCase();
  const digestHex = parts[3].toLowerCase();
  if (!HEX_32_RE.test(saltHex) || !HEX_64_RE.test(digestHex)) {
    return invalid;
  }

  return { valid: true, iterations, saltHex, digestHex };
}

export async function hashPasswordPBKDF2(
  password: string,
  saltHex?: string,
  iterations = PBKDF2_MIN_ITERATIONS
): Promise<string> {
  if (iterations < PBKDF2_MIN_ITERATIONS || iterations > PBKDF2_MAX_ITERATIONS) {
    throw new Error("Invalid PBKDF2 iteration count");
  }
  const normalizedSalt = saltHex ? saltHex.toLowerCase() : toHex(crypto.getRandomValues(new Uint8Array(16)));
  if (!HEX_32_RE.test(normalizedSalt)) {
    throw new Error("Invalid PBKDF2 salt format");
  }

  const keyMaterial = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromHex(normalizedSalt), iterations, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${iterations}$${normalizedSalt}$${toHex(bits)}`;
}

export async function verifyPasswordPBKDF2(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || typeof storedHash !== "string") return false;
  if (!storedHash.startsWith("pbkdf2_sha256$")) {
    return timingSafeEqual(password, storedHash);
  }
  const parsed = validatePBKDF2Format(storedHash);
  if (!parsed.valid) return false;

  const computed = await hashPasswordPBKDF2(password, parsed.saltHex, parsed.iterations);
  return timingSafeEqual(computed, `pbkdf2_sha256$${parsed.iterations}$${parsed.saltHex}$${parsed.digestHex}`);
}

export function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get("Cookie") || "";
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

export function buildSessionCookie(name: string, rawToken: string, maxAgeSeconds: number, env: Env): string {
  const sameSite = env.CROSS_SITE_COOKIES === "true" ? "SameSite=None" : "SameSite=Strict";
  return `${name}=${encodeURIComponent(rawToken)}; HttpOnly; Secure; ${sameSite}; Path=/; Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookie(name: string, env: Env): string {
  const sameSite = env.CROSS_SITE_COOKIES === "true" ? "SameSite=None" : "SameSite=Strict";
  return `${name}=; HttpOnly; Secure; ${sameSite}; Path=/; Max-Age=0`;
}

export function validateOriginAndCsrf(request: Request, env: Env, expectedCsrf?: string): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const allowedOrigin = (env.ALLOWED_ORIGIN || "").replace(/\/$/, "");
  const origin = (request.headers.get("Origin") || "").replace(/\/$/, "");
  if (!allowedOrigin || !origin || !timingSafeEqual(origin, allowedOrigin)) {
    return false;
  }

  if (expectedCsrf !== undefined) {
    const providedCsrf = request.headers.get("X-CSRF-Token") || "";
    if (!providedCsrf || !timingSafeEqual(providedCsrf, expectedCsrf)) {
      return false;
    }
  }

  return true;
}

export async function createAdminSession(env: Env, ipHash: string): Promise<{
  rawToken: string;
  csrfToken: string;
  maxAgeSeconds: number;
}> {
  const maxAgeSeconds = 60 * 60 * 4;
  const rawToken = generateRandomHex(32);
  const sessionHash = await hashSessionToken(rawToken, env.SESSION_SECRET || "at_friends_default_secret");
  const csrfToken = generateRandomHex(24);
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

  await env.DB.prepare(
    "INSERT INTO admin_sessions (session_hash, csrf_token, ip_hash, expires_at) VALUES (?, ?, ?, ?)"
  ).bind(sessionHash, csrfToken, ipHash, expiresAt).run();

  return { rawToken, csrfToken, maxAgeSeconds };
}

export async function requireAdminSession(request: Request, env: Env): Promise<SessionContext | null> {
  const cookies = parseCookies(request);
  const rawToken = cookies["at_admin_sid"];
  if (!rawToken || !HEX_64_RE.test(rawToken)) return null;

  const sessionHash = await hashSessionToken(rawToken, env.SESSION_SECRET || "at_friends_default_secret");
  const row = await env.DB.prepare(
    "SELECT session_hash, csrf_token, expires_at FROM admin_sessions WHERE session_hash = ?"
  ).bind(sessionHash).first<{ session_hash: string; csrf_token: string; expires_at: string }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare("DELETE FROM admin_sessions WHERE session_hash = ?").bind(sessionHash).run();
    return null;
  }

  if (!validateOriginAndCsrf(request, env, row.csrf_token)) return null;
  return { sessionHash: row.session_hash, csrfToken: row.csrf_token };
}

export async function createUserSession(env: Env, userId: string): Promise<{
  rawToken: string;
  csrfToken: string;
  maxAgeSeconds: number;
}> {
  const maxAgeSeconds = 60 * 60 * 24 * 7;
  const rawToken = generateRandomHex(32);
  const sessionHash = await hashSessionToken(rawToken, env.SESSION_SECRET || "at_friends_default_secret");
  const csrfToken = generateRandomHex(24);
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

  await env.DB.prepare(
    "INSERT INTO user_sessions (session_hash, user_id, csrf_token, expires_at) VALUES (?, ?, ?, ?)"
  ).bind(sessionHash, userId, csrfToken, expiresAt).run();

  return { rawToken, csrfToken, maxAgeSeconds };
}

export async function requireUserSession(request: Request, env: Env): Promise<SessionContext | null> {
  const cookies = parseCookies(request);
  const rawToken = cookies["at_user_sid"];
  if (!rawToken || !HEX_64_RE.test(rawToken)) return null;

  const sessionHash = await hashSessionToken(rawToken, env.SESSION_SECRET || "at_friends_default_secret");
  const row = await env.DB.prepare(
    "SELECT session_hash, user_id, csrf_token, expires_at FROM user_sessions WHERE session_hash = ?"
  ).bind(sessionHash).first<{ session_hash: string; user_id: string; csrf_token: string; expires_at: string }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare("DELETE FROM user_sessions WHERE session_hash = ?").bind(sessionHash).run();
    return null;
  }

  if (!validateOriginAndCsrf(request, env, row.csrf_token)) return null;
  return { sessionHash: row.session_hash, userId: row.user_id, csrfToken: row.csrf_token };
}
  
