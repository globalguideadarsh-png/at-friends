import { Env } from "../types";

export async function checkRateLimit(
  env: Env,
  rateKey: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(nowSec / windowSeconds) * windowSeconds;

  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (rate_key, window_start, attempts)
     VALUES (?, ?, 1)
     ON CONFLICT(rate_key, window_start)
     DO UPDATE SET attempts = rate_limits.attempts + 1
     RETURNING attempts`
  ).bind(rateKey, windowStart).first<{ attempts: number }>();

  const attempts = row?.attempts ?? 1;
  if (attempts > maxAttempts) {
    const retryAfterSeconds = Math.max(1, windowStart + windowSeconds - nowSec);
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function resetRateLimit(env: Env, rateKey: string): Promise<void> {
  await env.DB.prepare("DELETE FROM rate_limits WHERE rate_key = ?").bind(rateKey).run();
}
