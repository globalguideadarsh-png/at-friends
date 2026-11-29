import React from "react";
import { AlertTriangle, Shield } from "lucide-react";
import { useApp } from "../context/AppContext";

export const Footer: React.FC<{ onOpenAdmin: () => void }> = ({ onOpenAdmin }) => {
  const { settings, language } = useApp();

  return (
    <footer className="mt-14 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-bold">
              {language === "hi" ? "महत्वपूर्ण विधिक सूचना: " : "Legal Disclaimer: "}
            </span>
            {settings.disclaimer_text}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 text-xs text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2 font-medium text-slate-700">
            <Shield className="h-4 w-4 text-sky-600" />
            <span>
              © {new Date().getFullYear()} {settings.app_name}.{" "}
              {language === "hi"
                ? "सुरक्षित सरकारी एवं विधिक ड्राफ्टिंग प्लेटफ़ॉर्म।"
                : "Secure Government & Legal Drafting Platform."}
            </span>
          </div>
          <button
            onClick={onOpenAdmin}
            className="text-slate-400 underline-offset-2 hover:text-slate-700 hover:underline"
          >
            Owner Console
          </button>
        </div>
      </div>
    </footer>
  );
};
        
