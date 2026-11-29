import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiRequest, setCsrfToken } from "../lib/api";
import {
  Category,
  DocumentTemplate,
  LanguageCode,
  PublicBootstrapConfig,
  SiteSettings,
  UserProfile
} from "../types";

interface AppContextValue {
  loading: boolean;
  settings: SiteSettings;
  categories: Category[];
  templates: DocumentTemplate[];
  testimonials: PublicBootstrapConfig["testimonials"];
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  refreshConfig: () => Promise<void>;
  refreshUser: () => Promise<void>;
  logoutUser: () => Promise<void>;
}

const DEFAULT_SETTINGS: SiteSettings = {
  app_name: "AT Friends",
  tagline: "AI Government & Legal Document Drafter",
  primary_color: "#0f172a",
  accent_color: "#38bdf8",
  banner_text: "",
  maintenance_mode: 0,
  disclaimer_text:
    "यह एक AI-सहायता प्राप्त दस्तावेज़ ड्राफ्टिंग टूल है। किसी भी कार्यालय, बैंक, थाना या न्यायालय में जमा करने से पहले सभी विवरण स्वयं जांच लें।",
  free_daily_limit: 5,
  premium_price_inr: 199,
  premium_monthly_limit: 300,
  config_version: 1
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [testimonials, setTestimonials] = useState<PublicBootstrapConfig["testimonials"]>([]);
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem("at_friends_lang") as LanguageCode | null;
    return saved || "hi";
  });
  const [user, setUser] = useState<UserProfile | null>(null);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem("at_friends_lang", lang);
  };

  const refreshConfig = useCallback(async () => {
    try {
      const data = await apiRequest<PublicBootstrapConfig>("/api/config");
      if (data.settings) {
        setSettings(data.settings);
        document.documentElement.style.setProperty("--brand-primary", data.settings.primary_color);
        document.documentElement.style.setProperty("--brand-accent", data.settings.accent_color);
        document.title = `${data.settings.app_name} — ${data.settings.tagline}`;
      }
      setCategories(data.categories || []);
      setTemplates(data.templates || []);
      setTestimonials(data.testimonials || []);
    } catch {
      // Keep fallback defaults if offline or backend not yet bound
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ authenticated: boolean; user?: UserProfile; csrfToken?: string }>("/api/auth/me");
      if (res.authenticated && res.user) {
        setUser(res.user);
        if (res.csrfToken) setCsrfToken(res.csrfToken);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, []);

  const logoutUser = async () => {
    await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
    setCsrfToken("");
    setUser(null);
  };

  useEffect(() => {
    Promise.all([refreshConfig(), refreshUser()]).finally(() => setLoading(false));
  }, [refreshConfig, refreshUser]);

  return (
    <AppContext.Provider
      value={{
        loading,
        settings,
        categories,
        templates,
        testimonials,
        language,
        setLanguage,
        user,
        setUser,
        refreshConfig,
        refreshUser,
        logoutUser
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
    }
                                                   
