import React, { useState } from "react";
import { UserCheck, ArrowLeft, Lock, Mail, User } from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiRequest, setCsrfToken } from "../lib/api";
import { UserProfile } from "../types";

interface AuthPageProps {
  onSuccess: () => void;
  onBack: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onSuccess, onBack }) => {
  const { language, setUser } = useApp();
  const isEn = language === "en";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [displayName, setDisplayName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { identifier, password }
          : { display_name: displayName, identifier, password };

      const res = await apiRequest<{
        authenticated: boolean;
        user: UserProfile;
        csrfToken: string;
      }>(endpoint, {
        method: "POST",
        body: payload
      });

      if (res.authenticated && res.user) {
        setCsrfToken(res.csrfToken);
        setUser(res.user);
        onSuccess();
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <button
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{isEn ? "Back to Home" : "होमपेज पर वापस"}</span>
      </button>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-sky-400">
          <UserCheck className="h-5 w-5" />
        </div>

        <h1 className="text-lg font-bold text-navy-900">
          {mode === "login"
            ? isEn
              ? "Welcome Back"
              : "अपने खाते में लॉगिन करें"
            : isEn
            ? "Create Citizen / CSC Account"
            : "नया निःशुल्क खाता बनाएं"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {isEn
            ? "Save drafts securely in your private cloud vault and access anytime."
            : "अपने तैयार किए गए प्रार्थना पत्र सुरक्षित सेव रखें और कभी भी दोबारा संपादित करें।"}
        </p>

        <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`rounded-lg py-2 transition ${
              mode === "login" ? "bg-white text-navy-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {isEn ? "Login" : "लॉगिन"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`rounded-lg py-2 transition ${
              mode === "register" ? "bg-white text-navy-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {isEn ? "Register" : "नया खाता"}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {isEn ? "Full Name" : "आपका पूरा नाम"}
              </label>
              <div className="flex items-center rounded-xl border border-slate-200 px-3">
                <User className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={isEn ? "e.g. Adarsh Yadav" : "जैसे: आदर्श यादव"}
                  className="w-full px-2.5 py-2.5 text-xs outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {isEn ? "Email or 10-Digit Mobile Number" : "ईमेल या 10 अंकों का मोबाइल नंबर"}
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 px-3">
              <Mail className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={isEn ? "9876543210 or name@email.com" : "मोबाइल नंबर या ईमेल लिखें"}
                className="w-full px-2.5 py-2.5 text-xs outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {isEn ? "Password (Min 8 characters)" : "पासवर्ड (कम से कम 8 अक्षर)"}
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 px-3">
              <Lock className="h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-2.5 py-2.5 text-xs outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-navy-900 py-3 text-xs font-bold text-white transition hover:bg-sky-600 disabled:opacity-50"
          >
            {loading
              ? "..."
              : mode === "login"
              ? isEn
                ? "Sign In"
                : "लॉगिन करें"
              : isEn
              ? "Create Free Account"
              : "खाता बनाएं"}
          </button>
        </form>
      </div>
    </div>
  );
};
      
