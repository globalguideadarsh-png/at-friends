import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Download,
  Printer,
  Copy,
  Check,
  Save,
  ArrowLeft,
  AlertCircle,
  FileText
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { downloadAsDocx, triggerPrintPdf } from "../lib/exporter";
import { INDIAN_LANGUAGES, LanguageCode } from "../types";

interface StudioPageProps {
  initialTemplateId: string | null;
  initialDraft?: {
    id?: string;
    title: string;
    content: string;
    language: LanguageCode;
    templateId?: string | null;
  } | null;
  onBack: () => void;
  onRequireAuth: () => void;
}

export const StudioPage: React.FC<StudioPageProps> = ({
  initialTemplateId,
  initialDraft,
  onBack,
  onRequireAuth
}) => {
  const { templates, language, user, refreshUser } = useApp();
  const isEn = language === "en";

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    initialDraft?.templateId || initialTemplateId || templates[0]?.id || ""
  );
  const [draftLang, setDraftLang] = useState<LanguageCode>(initialDraft?.language || language);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [docTitle, setDocTitle] = useState<string>(initialDraft?.title || "");
  const [draftContent, setDraftContent] = useState<string>(initialDraft?.content || "");
  const [savedDocId, setSavedDocId] = useState<string | undefined>(initialDraft?.id);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!selectedTemplateId && templates.length > 0) {
      setSelectedTemplateId(templates[0].id);
    }
  }, [templates, selectedTemplateId]);

  const activeTemplate = templates.find((t) => t.id === selectedTemplateId);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTemplate) return;
    setError("");
    setStatusMsg("");
    setGenerating(true);

    try {
      const res = await apiRequest<{
        content: string;
        language: LanguageCode;
        template_title: string;
      }>("/api/generate", {
        method: "POST",
        body: {
          template_id: activeTemplate.id,
          language: draftLang,
          inputs
        }
      });

      setDraftContent(res.content);
      if (!docTitle) {
        setDocTitle(res.template_title);
      }
      if (user) {
        await refreshUser();
      }
    } catch (err: any) {
      setError(err.message || "Failed to generate draft");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToCloud = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!draftContent.trim()) return;

    setSaving(true);
    setError("");
    setStatusMsg("");

    try {
      const titleToUse =
        docTitle.trim() ||
        (activeTemplate ? (isEn ? activeTemplate.title_en : activeTemplate.title_hi) : "Official Draft");

      if (savedDocId) {
        await apiRequest(`/api/documents/${savedDocId}`, {
          method: "PUT",
          body: { title: titleToUse, content: draftContent }
        });
      } else {
        const res = await apiRequest<{ id: string }>("/api/documents", {
          method: "POST",
          body: {
            title: titleToUse,
            content: draftContent,
            language: draftLang,
            template_id: activeTemplate?.id || null,
            inputs
          }
        });
        setSavedDocId(res.id);
      }
      setStatusMsg(isEn ? "Saved to My Documents!" : "आपके खाते में सुरक्षित सेव हो गया!");
    } catch (err: any) {
      setError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!draftContent) return;
    await navigator.clipboard.writeText(draftContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isEn ? "All Templates" : "सभी टेम्पलेट"}</span>
        </button>

        {user && (
          <div className="rounded-xl bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-800">
            {isEn ? "Remaining Credits:" : "शेष क्रेडिट्स:"} {user.credits_remaining}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Panel: Dynamic Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleGenerate}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
          >
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                {isEn ? "Document Format" : "दस्तावेज़ का प्रकार चुनें"}
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => {
                  setSelectedTemplateId(e.target.value);
                  setInputs({});
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {isEn ? t.title_en : t.title_hi}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                {isEn ? "Drafting Language (12 Indian Languages)" : "पत्र की भाषा चुनें (12 भारतीय भाषाएँ)"}
              </label>
              <select
                value={draftLang}
                onChange={(e) => setDraftLang(e.target.value as LanguageCode)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-sky-500"
              >
                {INDIAN_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native} ({l.english})
                  </option>
                ))}
              </select>
            </div>

            <hr className="border-slate-100" />

            {activeTemplate?.fields.map((field) => (
              <div key={field.id}>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isEn ? field.label_en : field.label_hi}{" "}
                  {field.is_required === 1 && <span className="text-red-500">*</span>}
                </label>

                {field.field_type === "textarea" ? (
                  <textarea
                    rows={3}
                    required={field.is_required === 1}
                    maxLength={field.max_length}
                    value={inputs[field.field_key] || ""}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [field.field_key]: e.target.value }))
                    }
                    placeholder={isEn ? field.placeholder_en : field.placeholder_hi}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 outline-none focus:border-sky-500"
                  />
                ) : field.field_type === "select" ? (
                  <select
                    required={field.is_required === 1}
                    value={inputs[field.field_key] || ""}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [field.field_key]: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 outline-none focus:border-sky-500"
                  >
                    <option value="">{isEn ? "-- Select --" : "-- चुनें --"}</option>
                    {(JSON.parse(field.options_json || "[]") as string[]).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.field_type === "date" ? "date" : field.field_type === "number" ? "number" : "text"}
                    required={field.is_required === 1}
                    maxLength={field.max_length}
                    value={inputs[field.field_key] || ""}
                    onChange={(e) =>
                      setInputs((prev) => ({ ...prev, [field.field_key]: e.target.value }))
                    }
                    placeholder={isEn ? field.placeholder_en : field.placeholder_hi}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-slate-900 outline-none focus:border-sky-500"
                  />
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={generating || !activeTemplate}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-sky-600 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-sky-400" />
              <span>
                {generating
                  ? isEn
                    ? "Drafting Official Document..."
                    : "AI पत्र तैयार कर रहा है..."
                  : isEn
                  ? "Generate Legal / Official Draft"
                  : "प्रार्थना पत्र तैयार करें"}
              </span>
            </button>
          </form>
        </div>

        {/* Right Panel: Live Editable A4 Sheet & Export Toolbar */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder={isEn ? "Document Title..." : "दस्तावेज़ का शीर्षक..."}
              className="min-w-[160px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!draftContent}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? (isEn ? "Copied" : "कॉपी हुआ") : isEn ? "Copy" : "कॉपी"}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveToCloud}
                disabled={!draftContent || saving}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5 text-sky-600" />
                <span>{saving ? "..." : isEn ? "Save" : "सेव करें"}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadAsDocx(docTitle || "AT_Friends_Draft", draftContent, draftLang === "ur")}
                disabled={!draftContent}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Word (.docx)</span>
              </button>

              <button
                type="button"
                onClick={triggerPrintPdf}
                disabled={!draftContent}
                className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>PDF / Print</span>
              </button>
            </div>
          </div>

          {statusMsg && (
            <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
              {statusMsg}
            </div>
          )}

          {/* A4 Paper Sheet */}
          <div className="rounded-2xl border border-slate-200 bg-slate-200/60 p-3 sm:p-5">
            {draftContent ? (
              <div id="a4-print-sheet" className="mx-auto min-h-[540px] max-w-[210mm] rounded-lg bg-white p-6 shadow-md sm:p-10">
                <textarea
                  dir={draftLang === "ur" ? "rtl" : "ltr"}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  rows={22}
                  className="w-full resize-y border-0 bg-transparent text-sm leading-relaxed text-slate-900 outline-none"
                />
              </div>
            ) : (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <FileText className="mb-3 h-10 w-10 text-slate-300" />
                <div className="text-sm font-bold text-slate-700">
                  {isEn ? "Your A4 Document Sheet Will Appear Here" : "आपका A4 सरकारी / विधिक पत्र यहां दिखाई देगा"}
                </div>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  {isEn
                    ? "Fill the form on the left and click Generate. You can directly edit any line before downloading PDF or Word."
                    : "बाईं ओर विवरण भरें और बटन दबाएं। डाउनलोड करने से पहले आप इसमें कोई भी शब्द सीधे बदल सकते हैं।"}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
               
