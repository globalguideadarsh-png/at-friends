export type LanguageCode =
  | "hi"
  | "en"
  | "mr"
  | "bn"
  | "gu"
  | "ta"
  | "te"
  | "kn"
  | "ml"
  | "pa"
  | "or"
  | "ur";

export const INDIAN_LANGUAGES: Array<{ code: LanguageCode; native: string; english: string }> = [
  { code: "hi", native: "हिंदी", english: "Hindi" },
  { code: "en", native: "English", english: "English" },
  { code: "mr", native: "मराठी", english: "Marathi" },
  { code: "bn", native: "বাংলা", english: "Bengali" },
  { code: "gu", native: "ગુજરાતી", english: "Gujarati" },
  { code: "ta", native: "தமிழ்", english: "Tamil" },
  { code: "te", native: "తెలుగు", english: "Telugu" },
  { code: "kn", native: "ಕನ್ನಡ", english: "Kannada" },
  { code: "ml", native: "മലയാളം", english: "Malayalam" },
  { code: "pa", native: "ਪੰਜਾਬੀ", english: "Punjabi" },
  { code: "or", native: "ଓଡ଼ିଆ", english: "Odia" },
  { code: "ur", native: "اردو", english: "Urdu" }
];

export interface SiteSettings {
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
  config_version: number;
}

export interface Category {
  id: string;
  name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  icon: string;
  sort_order: number;
  is_active?: number;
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

export interface DocumentTemplate {
  id: string;
  category_id: string;
  title_en: string;
  title_hi: string;
  description_en: string;
  description_hi: string;
  system_prompt?: string;
  is_active?: number;
  sort_order: number;
  fields: TemplateField[];
}

export interface UserProfile {
  id: string;
  identifier: string;
  display_name: string;
  plan_tier: "free" | "premium";
  credits_remaining: number;
  total_documents_created: number;
  preferred_language: LanguageCode;
}

export interface SavedDocument {
  id: string;
  template_id: string | null;
  category_name?: string;
  title: string;
  language: LanguageCode;
  input_data_json: string;
  content: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface PublicBootstrapConfig {
  settings: SiteSettings;
  categories: Category[];
  templates: DocumentTemplate[];
  testimonials: Array<{
    id: string;
    author_name: string;
    role_label: string;
    rating: number;
    comment: string;
  }>;
  }
