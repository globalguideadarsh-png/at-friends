export interface Env {
  DB: D1Database;
  GROQ_API_KEY: string;
  ADMIN_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  ALLOWED_ORIGIN: string;
  CROSS_SITE_COOKIES?: string;
}

export interface SiteSettings {
  id: number;
  app_name: string;
  tagline: string;
  primary_color: string;
  accent_color: string;
  banner_text: string;
  maintenance_mode: number;
  disclaimer_text: string;
  free_daily_limit: number;
  premium_price_inr: number;
  premium_monthly_limit: number;
  default_retention_days: number;
  config_version: number;
  updated_at: string;
}

export interface Category {
  id: string;
  name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  icon: string;
  sort_order: number;
  is_active: number;
  template_count?: number;
}

export interface TemplateField {
  id: string;
  template_id: string;
  field_key: string;
  label_en: string;
  label_hi: string;
  field_type: "text" | "textarea" | "date" | "select" | "number";
  placeholder_en: string;
  placeholder_hi: string;
  options_json: string;
  max_length: number;
  is_required: number;
  sort_order: number;
}

export interface PublicTemplate {
  id: string;
  category_id: string;
  title_en: string;
  title_hi: string;
  description_en: string;
  description_hi: string;
  sort_order: number;
  fields: TemplateField[];
}

export interface AdminTemplate extends PublicTemplate {
  system_prompt: string;
  is_active: number;
}

export interface SessionContext {
  sessionHash: string;
  csrfToken: string;
  userId?: string;
}

export type AuditAction =
  | "ADMIN_LOGIN_SUCCESS"
  | "ADMIN_LOGIN_FAILED"
  | "ADMIN_LOGOUT"
  | "SETTINGS_UPDATED"
  | "CATEGORY_CREATED"
  | "CATEGORY_UPDATED"
  | "CATEGORY_DELETED"
  | "TEMPLATE_CREATED"
  | "TEMPLATE_UPDATED"
  | "TEMPLATE_DELETED"
  | "FEEDBACK_UPDATED";

export type AuditEntityType = "auth" | "settings" | "category" | "template" | "feedback";
