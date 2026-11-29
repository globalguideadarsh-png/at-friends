import React from "react";
import { Scale, Globe, FileText, User, ShieldCheck, LogOut } from "lucide-react";
import { useApp } from "../context/AppContext";
import { INDIAN_LANGUAGES, LanguageCode } from "../types";

export type ActiveView = "home" | "studio" | "library" | "auth" | "admin";

interface NavbarProps {
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeView, setActiveView }) => {
  const { settings, language, setLanguage, user, logoutUser } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      {settings.banner_text && (
        <div className="bg-navy-900 px-3 py-1.5 text-center text-xs font-medium text-sky-300">
          {settings.banner_text}
        </div>
      )}

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <button
          onClick={() => setActiveView("home")}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-sky-400 shadow-sm">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold leading-tight text-navy-900">
              {settings.app_name}
            </div>
            <div className="hidden text-[11px] text-slate-500 sm:block">
              {settings.tagline}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
            <Globe className="h-3.5 w-3.5 text-sky-600" />
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-semibold text-slate-800 outline-none"
            >
              {INDIAN_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setActiveView("studio")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeView === "studio"
                ? "bg-navy-900 text-white"
                : "bg-sky-50 text-sky-700 hover:bg-sky-100"
            }`}
          >
            {language === "hi" ? "ड्राफ्ट बनाएं" : "Create Draft"}
          </button>

          {user ? (
            <>
              <button
                onClick={() => setActiveView("library")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  activeView === "library"
                    ? "bg-navy-900 text-white"
                    : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {language === "hi" ? "मेरे दस्तावेज़" : "My Docs"}
                </span>
              </button>
              <button
                onClick={() => logoutUser()}
                title="Logout"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={() => setActiveView("auth")}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <User className="h-3.5 w-3.5" />
              <span>{language === "hi" ? "लॉगिन" : "Login"}</span>
            </button>
          )}

          <button
            onClick={() => setActiveView("admin")}
            title="Owner Console"
            className={`rounded-lg p-1.5 transition ${
              activeView === "admin"
                ? "bg-navy-900 text-sky-400"
                : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
              
