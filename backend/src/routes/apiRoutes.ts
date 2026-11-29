import { Env, TemplateField } from "../types";
import {
  generateRandomHex,
  requireAdminSession,
  requireUserSession,
  validateOriginAndCsrf
} from "../middleware/auth";
import { checkRateLimit } from "../middleware/rateLimit";
import { generateLegalDraft, SUPPORTED_LANGUAGES } from "../services/groq";
import { logAdminAudit } from "../services/audit";

export async function handlePublicConfig(env: Env, json: Function): Promise<Response> {
  const settings = await env.DB.prepare(
    `SELECT app_name, tagline, primary_color, accent_color, banner_text, maintenance_mode,
            disclaimer_text, free_daily_limit, premium_price_inr, premium_monthly_limit, config_version
     FROM site_settings WHERE id = 1`
  ).first();

  const { results: categories } = await env.DB.prepare(
    `SELECT c.id, c.name_en, c.name_hi, c.description_en, c.description_hi, c.icon, c.sort_order,
            COUNT(t.id) as template_count
     FROM categories c
     LEFT JOIN templates t ON t.category_id = c.id AND t.is_active = 1
     WHERE c.is_active = 1
     GROUP BY c.id
     ORDER BY c.sort_order ASC`
  ).all();

  // Strictly omit system_prompt from public payload
  const { results: templates } = await env.DB.prepare(
    `SELECT id, category_id, title_en, title_hi, description_en, description_hi, sort_order
     FROM templates WHERE is_active = 1 ORDER BY sort_order ASC`
  ).all<any>();

  const { results: fields } = await env.DB.prepare(
    `SELECT id, template_id, field_key, label_en, label_hi, field_type, placeholder_en, placeholder_hi, options_json, max_length, is_required, sort_order
     FROM template_fields ORDER BY sort_order ASC`
  ).all<TemplateField>();

  const fieldsByTpl = new Map<string, TemplateField[]>();
  for (const f of fields) {
    const arr = fieldsByTpl.get(f.template_id) || [];
    arr.push(f);
    fieldsByTpl.set(f.template_id, arr);
  }

  const enrichedTemplates = templates.map((t) => ({
    ...t,
    fields: fieldsByTpl.get(t.id) || []
  }));

  const { results: testimonials } = await env.DB.prepare(
    `SELECT id, author_name, role_label, rating, message as comment
     FROM user_feedback WHERE is_public_approved = 1 ORDER BY created_at DESC LIMIT 6`
  ).all();

  return json({ settings, categories, templates: enrichedTemplates, testimonials }, 200);
}

export async function handleGenerateDocument(request: Request, env: Env, json: Function): Promise<Response> {
  if (!validateOriginAndCsrf(request, env)) return json({ error: "Invalid request origin" }, 403);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = await checkRateLimit(env, `ai_gen:${ip}`, 15, 3600);
  if (!rl.allowed) return json({ error: "Rate limit exceeded. Please wait before generating more drafts." }, 429);

  const settings = await env.DB.prepare("SELECT maintenance_mode FROM site_settings WHERE id = 1").first<{ maintenance_mode: number }>();
  if (settings?.maintenance_mode === 1) {
    return json({ error: "Platform is currently under scheduled maintenance." }, 503);
  }

  const userSession = await requireUserSession(request, env);
  if (userSession?.userId) {
    const u = await env.DB.prepare("SELECT credits_remaining FROM users WHERE id = ?").bind(userSession.userId).first<{ credits_remaining: number }>();
    if (u && u.credits_remaining <= 0) {
      return json({ error: "Usage limit reached for your current plan." }, 402);
    }
  }

  const body = await request.json().catch(() => null);
  const templateId = typeof body?.template_id === "string" ? body.template_id.trim() : "";
  const language = typeof body?.language === "string" && SUPPORTED_LANGUAGES[body.language] ? body.language : "hi";
  const rawInputs = body?.inputs && typeof body.inputs === "object" ? body.inputs : {};

  const template = await env.DB.prepare(
    "SELECT id, title_en, title_hi, system_prompt FROM templates WHERE id = ? AND is_active = 1"
  ).bind(templateId).first<{ id: string; title_en: string; title_hi: string; system_prompt: string }>();

  if (!template) return json({ error: "Selected document template not found" }, 404);

  const { results: schemaFields } = await env.DB.prepare(
    "SELECT field_key, label_en, field_type, options_json, max_length, is_required FROM template_fields WHERE template_id = ? ORDER BY sort_order ASC"
  ).bind(templateId).all<TemplateField>();

  const validatedInputs: Record<string, string> = {};
  for (const field of schemaFields) {
    const rawVal = rawInputs[field.field_key];
    const strVal = typeof rawVal === "string" || typeof rawVal === "number" ? String(rawVal).trim() : "";

    if (field.is_required === 1 && !strVal) {
      return json({ error: `Required field missing: ${field.label_en}` }, 400);
    }
    if (strVal.length > field.max_length) {
      return json({ error: `${field.label_en} exceeds maximum length of ${field.max_length} characters` }, 400);
    }
    if (field.field_type === "select" && strVal) {
      const allowedOpts: string[] = JSON.parse(field.options_json || "[]");
      if (allowedOpts.length > 0 && !allowedOpts.includes(strVal)) {
        return json({ error: `Invalid option selected for ${field.label_en}` }, 400);
      }
    }
    validatedInputs[field.label_en] = strVal;
  }

  const aiResult = await generateLegalDraft(env, template.system_prompt, language, validatedInputs);

  const logId = "log_" + generateRandomHex(10);
  const estCost = Number((((aiResult.promptTokens + aiResult.completionTokens) / 1_000_000) * 0.7).toFixed(6));

  await env.DB.prepare(
    "INSERT INTO ai_usage_logs (id, user_id, template_id, language, prompt_tokens, completion_tokens, estimated_cost_usd) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(logId, userSession?.userId || null, template.id, language, aiResult.promptTokens, aiResult.completionTokens, estCost).run();

  if (userSession?.userId) {
    await env.DB.prepare(
      "UPDATE users SET credits_remaining = MAX(0, credits_remaining - 1), total_documents_created = total_documents_created + 1, last_active_at = datetime('now') WHERE id = ?"
    ).bind(userSession.userId).run();
  }

  return json({
    content: aiResult.content,
    language,
    template_title: language === "en" ? template.title_en : template.title_hi
  }, 200);
}

// --- User Documents CRUD ---
export async function handleUserDocuments(request: Request, env: Env, docId: string | null, json: Function): Promise<Response> {
  const session = await requireUserSession(request, env);
  if (!session || !session.userId) return json({ error: "Please login to manage documents" }, 401);

  const method = request.method.toUpperCase();

  if (method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT d.id, d.template_id, d.title, d.language, d.input_data_json, d.content, d.expires_at, d.created_at, d.updated_at,
              c.name_hi as category_name
       FROM user_documents d
       LEFT JOIN templates t ON t.id = d.template_id
       LEFT JOIN categories c ON c.id = t.category_id
       WHERE d.user_id = ?
       ORDER BY d.updated_at DESC`
    ).bind(session.userId).all();
    return json({ documents: results }, 200);
  }

  if (method === "POST") {
    const body = await request.json().catch(() => null);
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 150) : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const language = typeof body?.language === "string" && SUPPORTED_LANGUAGES[body.language] ? body.language : "hi";
    const templateId = typeof body?.template_id === "string" ? body.template_id : null;
    const inputDataJson = JSON.stringify(body?.inputs || {}).slice(0, 5000);

    if (!title || content.length < 10 || content.length > 25000) {
      return json({ error: "Valid title and document content required" }, 400);
    }

    const userRow = await env.DB.prepare("SELECT retention_days FROM users WHERE id = ?").bind(session.userId).first<{ retention_days: number }>();
    const days = userRow?.retention_days || 90;
    const expiresAt = new Date(Date.now() + days * 86400 * 1000).toISOString();
    const id = "doc_" + generateRandomHex(12);

    await env.DB.prepare(
      "INSERT INTO user_documents (id, user_id, template_id, title, language, input_data_json, content, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, session.userId, templateId, title, language, inputDataJson, content, expiresAt).run();

    return json({ id, saved: true }, 201);
  }

  if (method === "PUT" && docId) {
    const body = await request.json().catch(() => null);
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 150) : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    if (!title || content.length < 10 || content.length > 25000) {
      return json({ error: "Valid title and content required" }, 400);
    }

    const res = await env.DB.prepare(
      "UPDATE user_documents SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
    ).bind(title, content, docId, session.userId).run();

    if (!res.meta.changes) return json({ error: "Document not found" }, 404);
    return json({ updated: true }, 200);
  }

  if (method === "DELETE" && docId) {
    const res = await env.DB.prepare(
      "DELETE FROM user_documents WHERE id = ? AND user_id = ?"
    ).bind(docId, session.userId).run();
    if (!res.meta.changes) return json({ error: "Document not found" }, 404);
    return json({ deleted: true }, 200);
  }

  return json({ error: "Method not allowed" }, 405);
}

// --- Feedback Submission ---
export async function handleSubmitFeedback(request: Request, env: Env, json: Function): Promise<Response> {
  if (!validateOriginAndCsrf(request, env)) return json({ error: "Invalid origin" }, 403);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = await checkRateLimit(env, `fb:${ip}`, 5, 3600);
  if (!rl.allowed) return json({ error: "Too many submissions" }, 429);

  const userSession = await requireUserSession(request, env).catch(() => null);
  const body = await request.json().catch(() => null);
  const authorName = typeof body?.author_name === "string" ? body.author_name.trim().slice(0, 60) : "";
  const roleLabel = typeof body?.role_label === "string" ? body.role_label.trim().slice(0, 40) : "Citizen";
  const feedbackType = ["suggestion", "template_request", "issue", "review"].includes(body?.feedback_type)
    ? body.feedback_type
    : "suggestion";
  const rating = Number.isInteger(body?.rating) && body.rating >= 1 && body.rating <= 5 ? body.rating : 5;
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 1000) : "";

  if (authorName.length < 2 || message.length < 5) {
    return json({ error: "Name and feedback message are required" }, 400);
  }

  const id = "fb_" + generateRandomHex(10);
  await env.DB.prepare(
    "INSERT INTO user_feedback (id, user_id, author_name, role_label, feedback_type, rating, message) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(id, userSession?.userId || null, authorName, roleLabel, feedbackType, rating, message).run();

  return json({ submitted: true, id }, 201);
}

// --- Owner Admin Panel APIs (10-Section SaaS Console) ---
export async function handleAdminRoutes(request: Request, env: Env, subPath: string, json: Function): Promise<Response> {
  const admin = await requireAdminSession(request, env);
  if (!admin) return json({ error: "Admin authentication required" }, 401);

  const method = request.method.toUpperCase();

  // 1. Complete Bootstrap & Analytics Overview
  if (method === "GET" && subPath === "/bootstrap") {
    const settings = await env.DB.prepare("SELECT * FROM site_settings WHERE id = 1").first();
    const { results: categories } = await env.DB.prepare("SELECT * FROM categories ORDER BY sort_order ASC").all();
    const { results: templates } = await env.DB.prepare("SELECT * FROM templates ORDER BY sort_order ASC").all<any>();
    const { results: fields } = await env.DB.prepare("SELECT * FROM template_fields ORDER BY sort_order ASC").all<TemplateField>();
    const { results: users } = await env.DB.prepare(
      "SELECT id, identifier, display_name, plan_tier, credits_remaining, total_documents_created, created_at, last_active_at FROM users ORDER BY created_at DESC LIMIT 200"
    ).all();
    const { results: feedback } = await env.DB.prepare("SELECT * FROM user_feedback ORDER BY created_at DESC LIMIT 100").all();
    const { results: auditLogs } = await env.DB.prepare("SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 100").all();

    const stats = await env.DB.prepare(`
      SELECT
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM users WHERE created_at >= datetime('now', '-7 days')) as new_users_7d,
        (SELECT COUNT(*) FROM users WHERE last_active_at >= datetime('now', '-7 days')) as active_users_7d,
        (SELECT COUNT(*) FROM user_documents) as total_saved_docs,
        (SELECT COUNT(*) FROM ai_usage_logs) as total_ai_requests,
        (SELECT COALESCE(SUM(estimated_cost_usd), 0) FROM ai_usage_logs) as total_ai_cost_usd,
        (SELECT COUNT(*) FROM users WHERE plan_tier = 'premium') as premium_users
    `).first();

    const { results: langBreakdown } = await env.DB.prepare(
      "SELECT language, COUNT(*) as count FROM ai_usage_logs GROUP BY language ORDER BY count DESC"
    ).all();

    const { results: popularTemplates } = await env.DB.prepare(
      `SELECT t.title_hi, t.title_en, COUNT(l.id) as count
       FROM ai_usage_logs l JOIN templates t ON t.id = l.template_id
       GROUP BY l.template_id ORDER BY count DESC LIMIT 6`
    ).all();

    const { results: dailyActivity } = await env.DB.prepare(
      `SELECT substr(created_at, 1, 10) as day, COUNT(*) as requests
       FROM ai_usage_logs WHERE created_at >= datetime('now', '-14 days')
       GROUP BY day ORDER BY day ASC`
    ).all();

    const fieldsMap = new Map<string, TemplateField[]>();
    for (const f of fields) {
      const list = fieldsMap.get(f.template_id) || [];
      list.push(f);
      fieldsMap.set(f.template_id, list);
    }

    return json({
      csrfToken: admin.csrfToken,
      settings,
      categories,
      templates: templates.map((t) => ({ ...t, fields: fieldsMap.get(t.id) || [] })),
      users,
      feedback,
      auditLogs,
      analytics: { stats, langBreakdown, popularTemplates, dailyActivity }
    }, 200);
  }

  // 2. Update Site Settings
  if (method === "PUT" && subPath === "/settings") {
    const b = await request.json().catch(() => null);
    if (!b) return json({ error: "Invalid payload" }, 400);

    await env.DB.prepare(
      `UPDATE site_settings SET
        app_name = ?, tagline = ?, primary_color = ?, accent_color = ?, banner_text = ?,
        maintenance_mode = ?, disclaimer_text = ?, free_daily_limit = ?, premium_price_inr = ?,
        premium_monthly_limit = ?, config_version = config_version + 1, updated_at = datetime('now')
       WHERE id = 1`
    ).bind(
      String(b.app_name || "AT Friends").slice(0, 60),
      String(b.tagline || "").slice(0, 140),
      /^#[0-9a-fA-F]{6}$/.test(b.primary_color) ? b.primary_color : "#0f172a",
      /^#[0-9a-fA-F]{6}$/.test(b.accent_color) ? b.accent_color : "#38bdf8",
      String(b.banner_text || "").slice(0, 200),
      b.maintenance_mode ? 1 : 0,
      String(b.disclaimer_text || "").slice(0, 500),
      Math.max(1, Math.min(500, Number(b.free_daily_limit) || 5)),
      Math.max(0, Number(b.premium_price_inr) || 199),
      Math.max(1, Number(b.premium_monthly_limit) || 300)
    ).run();

    await logAdminAudit(env, request, "SETTINGS_UPDATED", "settings", "site_settings");
    return json({ updated: true }, 200);
  }

  // 3. Categories CRUD
  if (subPath.startsWith("/categories")) {
    const catId = subPath.replace("/categories", "").replace(/^\//, "");
    if (method === "POST") {
      const b = await request.json().catch(() => null);
      const id = "cat_" + generateRandomHex(6);
      await env.DB.prepare(
        "INSERT INTO categories (id, name_en, name_hi, description_en, description_hi, icon, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(
        id,
        String(b?.name_en || "").slice(0, 80),
        String(b?.name_hi || "").slice(0, 80),
        String(b?.description_en || "").slice(0, 200),
        String(b?.description_hi || "").slice(0, 200),
        String(b?.icon || "file-text").slice(0, 30),
        Number(b?.sort_order) || 10,
        b?.is_active === 0 ? 0 : 1
      ).run();
      await env.DB.prepare("UPDATE site_settings SET config_version = config_version + 1 WHERE id = 1").run();
      await logAdminAudit(env, request, "CATEGORY_CREATED", "category", id);
      return json({ id, created: true }, 201);
    }
    if (method === "PUT" && catId) {
      const b = await request.json().catch(() => null);
      await env.DB.prepare(
        "UPDATE categories SET name_en = ?, name_hi = ?, description_en = ?, description_hi = ?, icon = ?, sort_order = ?, is_active = ? WHERE id = ?"
      ).bind(
        String(b?.name_en || "").slice(0, 80),
        String(b?.name_hi || "").slice(0, 80),
        String(b?.description_en || "").slice(0, 200),
        String(b?.description_hi || "").slice(0, 200),
        String(b?.icon || "file-text").slice(0, 30),
        Number(b?.sort_order) || 10,
        b?.is_active === 0 ? 0 : 1,
        catId
      ).run();
      await env.DB.prepare("UPDATE site_settings SET config_version = config_version + 1 WHERE id = 1").run();
      await logAdminAudit(env, request, "CATEGORY_UPDATED", "category", catId);
      return json({ updated: true }, 200);
    }
    if (method === "DELETE" && catId) {
      await env.DB.prepare("DELETE FROM categories WHERE id = ?").bind(catId).run();
      await env.DB.prepare("UPDATE site_settings SET config_version = config_version + 1 WHERE id = 1").run();
      await logAdminAudit(env, request, "CATEGORY_DELETED", "category", catId);
      return json({ deleted: true }, 200);
    }
  }

  // 4. Templates + Dynamic Fields CRUD
  if (subPath.startsWith("/templates")) {
    const tplId = subPath.replace("/templates", "").replace(/^\//, "");
    if (method === "POST" || (method === "PUT" && tplId)) {
      const b = await request.json().catch(() => null);
      const id = method === "POST" ? "tpl_" + generateRandomHex(6) : tplId;
      const fields: any[] = Array.isArray(b?.fields) ? b.fields : [];

      const stmts: D1PreparedStatement[] = [];
      if (method === "POST") {
        stmts.push(
          env.DB.prepare(
            "INSERT INTO templates (id, category_id, title_en, title_hi, description_en, description_hi, system_prompt, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
          ).bind(
            id,
            String(b?.category_id || ""),
            String(b?.title_en || "").slice(0, 120),
            String(b?.title_hi || "").slice(0, 120),
            String(b?.description_en || "").slice(0, 250),
            String(b?.description_hi || "").slice(0, 250),
            String(b?.system_prompt || "").slice(0, 2000),
            b?.is_active === 0 ? 0 : 1,
            Number(b?.sort_order) || 10
          )
        );
      } else {
        stmts.push(
          env.DB.prepare(
            "UPDATE templates SET category_id = ?, title_en = ?, title_hi = ?, description_en = ?, description_hi = ?, system_prompt = ?, is_active = ?, sort_order = ?, updated_at = datetime('now') WHERE id = ?"
          ).bind(
            String(b?.category_id || ""),
            String(b?.title_en || "").slice(0, 120),
            String(b?.title_hi || "").slice(0, 120),
            String(b?.description_en || "").slice(0, 250),
            String(b?.description_hi || "").slice(0, 250),
            String(b?.system_prompt || "").slice(0, 2000),
            b?.is_active === 0 ? 0 : 1,
            Number(b?.sort_order) || 10,
            id
              )
  );
}

if (Array.isArray(b?.fields)) {
  stmts.push(env.DB.prepare("DELETE FROM template_fields WHERE template_id = ?").bind(id));
  b.fields.forEach((f: any, idx: number) => {
    stmts.push(
      env.DB.prepare(
        "INSERT INTO template_fields (id, template_id, field_key, label_en, label_hi, field_type, placeholder_en, placeholder_hi, options_json, is_required, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(
        String(f?.id || `fld_${Date.now()}_${idx}`),
        id,
        String(f?.field_key || `field_${idx + 1}`).slice(0, 64),
        String(f?.label_en || "").slice(0, 120),
        String(f?.label_hi || "").slice(0, 120),
        String(f?.field_type || "text").slice(0, 32),
        String(f?.placeholder_en || "").slice(0, 160),
        String(f?.placeholder_hi || "").slice(0, 160),
        f?.options_json ? JSON.stringify(f.options_json) : null,
        f?.is_required === 0 ? 0 : 1,
        Number(f?.sort_order) || idx + 1
      )
    );
  });
}

await env.DB.batch(stmts);
await logAdminAudit(env, admin.email, isNew ? "CREATE_TEMPLATE" : "UPDATE_TEMPLATE", id);
return new Response(JSON.stringify({ ok: true, id }), {
  status: 200,
  headers: { "Content-Type": "application/json" }
});
    }
  }
}
  
  
    
