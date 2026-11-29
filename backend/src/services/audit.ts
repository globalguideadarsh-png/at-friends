import { AuditAction, AuditEntityType, Env } from "../types";
import { generateRandomHex, sha256Hex } from "../middleware/auth";

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export async function logAdminAudit(
  env: Env,
  request: Request,
  action: AuditAction,
  entityType: AuditEntityType,
  entityId: string
): Promise<void> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = (await sha256Hex(`${env.SESSION_SECRET}:${ip}`)).slice(0, 16);
  const id = "aud_" + generateRandomHex(8);
  const safeEntityId = SAFE_ID_RE.test(entityId) ? entityId : "invalid_id";

  await env.DB.prepare(
    "INSERT INTO admin_audit_logs (id, action, entity_type, entity_id, ip_hash) VALUES (?, ?, ?, ?, ?)"
  ).bind(id, action, entityType, safeEntityId, ipHash).run();
}
