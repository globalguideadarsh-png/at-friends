import { Env } from "../types";
import {
  buildSessionCookie,
  clearSessionCookie,
  createAdminSession,
  createUserSession,
  generateRandomHex,
  hashPasswordPBKDF2,
  hashSessionToken,
  parseCookies,
  requireAdminSession,
  requireUserSession,
  sha256Hex,
  validateOriginAndCsrf,
  verifyPasswordPBKDF2
} from "../middleware/auth";
import { checkRateLimit, resetRateLimit } from "../middleware/rateLimit";
import { logAdminAudit } from "../services/audit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_RE = /^[6-9]\d{9}$/;

function normalizeIdentifier(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  if (EMAIL_RE.test(trimmed) && trimmed.length <= 120) return trimmed;
  if (MOBILE_RE.test(trimmed)) return trimmed;
  return null;
}

export async function runRetentionAndSessionCleanup(env: Env): Promise<void> {
  const nowIso = new Date().toISOString();
  const cutoffWindow = Math.floor(Date.now() / 1000) - 86400;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM user_sessions WHERE expires_at <= ?").bind(nowIso),
    env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").bind(nowIso),
    env.DB.prepare("DELETE FROM user_documents WHERE expires_at <= ?").bind(nowIso),
    env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(cutoffWindow)
  ]);
}

export async function handleUserRegister(request: Request, env: Env, json: Function): Promise<Response> {
  if (!validateOriginAndCsrf(request, env)) return json({ error: "Invalid request origin" }, 403);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = await checkRateLimit(env, `user_reg:${ip}`, 5, 3600);
  if (!rl.allowed) return json({ error: "Too many registration attempts" }, 429);

  const body = await request.json().catch(() => null);
  const identifier = normalizeIdentifier(body?.identifier);
  const displayName = typeof body?.display_name === "string" ? body.display_name.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!identifier) return json({ error: "Valid email or 10-digit Indian mobile number required" }, 400);
  if (displayName.length < 2 || displayName.length > 60) return json({ error: "Display name must be 2-60 characters" }, 400);
  if (password.length < 8 || password.length > 72) return json({ error: "Password must be 8-72 characters" }, 400);

  const existing = await env.DB.prepare("SELECT id FROM users WHERE identifier = ?").bind(identifier).first();
  if (existing) return json({ error: "Account already exists" }, 409);

  const settings = await env.DB.prepare("SELECT free_daily_limit FROM site_settings WHERE id = 1").first<{ free_daily_limit: number }>();
  const initialCredits = settings?.free_daily_limit ?? 5;

  const userId = "usr_" + generateRandomHex(12);
  const passwordHash = await hashPasswordPBKDF2(password);

  await env.DB.prepare(
    "INSERT INTO users (id, identifier, display_name, password_hash, credits_remaining) VALUES (?, ?, ?, ?, ?)"
  ).bind(userId, identifier, displayName, passwordHash, initialCredits).run();

  const session = await createUserSession(env, userId);
  return json(
    {
      authenticated: true,
      user: { id: userId, identifier, display_name: displayName, plan_tier: "free", credits_remaining: initialCredits, total_documents_created: 0, preferred_language: "hi" },
      csrfToken: session.csrfToken
    },
    201,
    { "Set-Cookie": buildSessionCookie("at_user_sid", session.rawToken, session.maxAgeSeconds, env) }
  );
}

export async function handleUserLogin(request: Request, env: Env, json: Function): Promise<Response> {
  if (!validateOriginAndCsrf(request, env)) return json({ error: "Invalid request origin" }, 403);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const body = await request.json().catch(() => null);
  const identifier = normalizeIdentifier(body?.identifier);
  const password = typeof body?.password === "string" ? body.password : "";

  if (!identifier || !password || password.length > 72) return json({ error: "Invalid credentials" }, 400);

  const rlKey = `user_login:${ip}:${identifier}`;
  const rl = await checkRateLimit(env, rlKey, 5, 900);
  if (!rl.allowed) return json({ error: "Account temporarily locked. Try again later." }, 429);

  const user = await env.DB.prepare(
    "SELECT id, identifier, display_name, password_hash, plan_tier, credits_remaining, total_documents_created, preferred_language FROM users WHERE identifier = ?"
  ).bind(identifier).first<any>();

  const dummyHash = "pbkdf2_sha256$100000$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000";
  const valid = await verifyPasswordPBKDF2(password, user ? user.password_hash : dummyHash);
  if (!user || !valid) return json({ error: "Invalid credentials" }, 401);

  await resetRateLimit(env, rlKey);
  await runRetentionAndSessionCleanup(env);
  await env.DB.prepare("UPDATE users SET last_active_at = datetime('now') WHERE id = ?").bind(user.id).run();

  const session = await createUserSession(env, user.id);
  const { password_hash, ...safeUser } = user;

  return json(
    { authenticated: true, user: safeUser, csrfToken: session.csrfToken },
    200,
    { "Set-Cookie": buildSessionCookie("at_user_sid", session.rawToken, session.maxAgeSeconds, env) }
  );
}

export async function handleUserMe(request: Request, env: Env, json: Function): Promise<Response> {
  const session = await requireUserSession(request, env);
  if (!session || !session.userId) return json({ authenticated: false }, 200);

  const user = await env.DB.prepare(
    "SELECT id, identifier, display_name, plan_tier, credits_remaining, total_documents_created, preferred_language FROM users WHERE id = ?"
  ).bind(session.userId).first();

  if (!user) return json({ authenticated: false }, 200);
  return json({ authenticated: true, user, csrfToken: session.csrfToken }, 200);
}

export async function handleUserLogout(request: Request, env: Env, json: Function): Promise<Response> {
  const session = await requireUserSession(request, env);
  if (session) {
    await env.DB.prepare("DELETE FROM user_sessions WHERE session_hash = ?").bind(session.sessionHash).run();
  }
  return json({ authenticated: false }, 200, { "Set-Cookie": clearSessionCookie("at_user_sid", env) });
}

export async function handleDeleteAccount(request: Request, env: Env, json: Function): Promise<Response> {
  const session = await requireUserSession(request, env);
  if (!session || !session.userId) return json({ error: "Unauthorized" }, 401);

  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(session.userId).run();
  return json({ deleted: true }, 200, { "Set-Cookie": clearSessionCookie("at_user_sid", env) });
}

export async function handleAdminLogin(request: Request, env: Env, json: Function): Promise<Response> {
  if (!validateOriginAndCsrf(request, env)) return json({ error: "Invalid request origin" }, 403);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = (await sha256Hex(`${env.SESSION_SECRET}:${ip}`)).slice(0, 16);
  const rlKey = `admin_login:${ipHash}`;

  const rl = await checkRateLimit(env, rlKey, 5, 900);
  if (!rl.allowed) return json({ error: "Too many failed admin login attempts" }, 429);

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!password || password.length > 128) return json({ error: "Invalid admin password" }, 400);

  const valid = await verifyPasswordPBKDF2(password, env.ADMIN_PASSWORD_HASH);
  if (!valid) {
    await logAdminAudit(env, request, "ADMIN_LOGIN_FAILED", "auth", "owner");
    return json({ error: "Invalid admin password" }, 401);
  }

  await resetRateLimit(env, rlKey);
  await runRetentionAndSessionCleanup(env);

  const cookies = parseCookies(request);
  if (cookies["at_admin_sid"] && /^[0-9a-f]{64}$/.test(cookies["at_admin_sid"])) {
    const oldHash = await hashSessionToken(cookies["at_admin_sid"], env.SESSION_SECRET);
    await env.DB.prepare("DELETE FROM admin_sessions WHERE session_hash = ?").bind(oldHash).run();
  }

  const session = await createAdminSession(env, ipHash);
  await logAdminAudit(env, request, "ADMIN_LOGIN_SUCCESS", "auth", "owner");

  return json(
    { authenticated: true, csrfToken: session.csrfToken },
    200,
    { "Set-Cookie": buildSessionCookie("at_admin_sid", session.rawToken, session.maxAgeSeconds, env) }
  );
}

export async function handleAdminLogout(request: Request, env: Env, json: Function): Promise<Response> {
  const session = await requireAdminSession(request, env);
  if (!session) return json({ error: "Unauthorized" }, 401);

  await env.DB.prepare("DELETE FROM admin_sessions WHERE session_hash = ?").bind(session.sessionHash).run();
  await logAdminAudit(env, request, "ADMIN_LOGOUT", "auth", "owner");

  return json({ authenticated: false }, 200, { "Set-Cookie": clearSessionCookie("at_admin_sid", env) });
                                         }
                                   
