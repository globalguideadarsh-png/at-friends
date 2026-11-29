import React, { useState } from "react";
import {
  Search,
  Landmark,
  Shield,
  Scale,
  CreditCard,
  Building,
  GraduationCap,
  FileText,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Star,
  Send
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";

interface HomePageProps {
  onSelectTemplate: (templateId: string) => void;
  onStartBlank: () => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  landmark: <Landmark className="h-5 w-5" />,
  shield: <Shield className="h-5 w-5" />,
  scale: <Scale className="h-5 w-5" />,
  "credit-card": <CreditCard className="h-5 w-5" />,
  building: <Building className="h-5 w-5" />,
  "graduation-cap": <GraduationCap className="h-5 w-5" />,
  "file-text": <FileText className="h-5 w-5" />
};

export const HomePage: React.FC<HomePageProps> = ({ onSelectTemplate, onStartBlank }) => {
  const { settings, categories, templates, testimonials, language } = useApp();
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("all");

  const [fbName, setFbName] = useState("");
  const [fbRole, setFbRole] = useState("");
  const [fbMessage, setFbMessage] = useState("");
  const [fbStatus, setFbStatus] = useState<string>("");
  const [submittingFb, setSubmittingFb] = useState(false);

  const isEn = language === "en";

  const filteredTemplates = templates.filter((t) => {
    const matchesCat = selectedCat === "all" || t.category_id === selectedCat;
    const q = search.trim().toLowerCase();
    if (!q) return matchesCat;
    return (
      matchesCat &&
      (t.title_en.toLowerCase().includes(q) ||
        t.title_hi.toLowerCase().includes(q) ||
        t.description_en.toLowerCase().includes(q) ||
        t.description_hi.toLowerCase().includes(q))
    );
  });

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingFb(true);
    setFbStatus("");
    try {
      await apiRequest("/api/feedback", {
        method: "POST",
        body: {
          author_name: fbName,
          role_label: fbRole || "Citizen",
          feedback_type: "review",
          rating: 5,
          message: fbMessage
        }
      });
      setFbName("");
      setFbRole("");
      setFbMessage("");
      setFbStatus(
        isEn
          ? "Thank you! Your feedback has been submitted."
          : "धन्यवाद! आपका सुझाव सफलतापूर्वक भेज दिया गया है।"
      );
    } catch (err: any) {
      setFbStatus(err.message || "Error");
    } finally {
      setSubmittingFb(false);
    }
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-slate-800 px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 text-xs font-medium text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isEn
                ? "12 Indian Languages • Print-Ready A4 PDF & Word (.docx)"
                : "12 भारतीय भाषाएँ • प्रिंट के लिए तैयार A4 PDF और Word (.docx)"}
            </span>
          </div>

          <h1 className="mx-auto max-w-3xl text-2xl font-bold leading-snug sm:text-4xl">
            {isEn
              ? "Draft Official Government, Police, Bank & Court Applications in Seconds"
              : "सरकारी, पुलिस, बैंक और न्यायालय के प्रार्थना पत्र मिनटों में तैयार करें"}
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            {isEn
              ? "Fill simple details, generate authentic legal & official letters with strict factual accuracy, edit live on an A4 sheet, and download instantly."
              : "सरल विवरण भरें, बिना किसी गलत धारा या झूठे तथ्य के शुद्ध आधिकारिक पत्र तैयार करें, A4 शीट पर संपादित करें और तुरंत डाउनलोड करें।"}
          </p>

          {/* Search Bar */}
          <div className="mx-auto mt-7 flex max-w-xl items-center rounded-2xl bg-white p-1.5 shadow-xl">
            <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? "Search TC, Lost Mobile, Bank KYC, Bijli Bill, Court..."
                  : "खोजें: टीसी, मोबाइल गुमशुदगी, बैंक KYC, बिजली बिल, तारीख अर्जी..."
              }
              className="w-full px-3 py-2 text-sm text-slate-900 outline-none"
            />
            <button
              onClick={onStartBlank}
              className="shrink-0 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-600"
            >
              {isEn ? "Open Studio" : "ड्राफ्ट बनाएं"}
            </button>
          </div>
        </div>
      </section>

      {/* Categories & Templates */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-navy-900 sm:text-xl">
              {isEn ? "Select Document Category & Template" : "दस्तावेज़ की श्रेणी एवं टेम्पलेट चुनें"}
            </h2>
            <p className="text-xs text-slate-500">
              {isEn
                ? "Verified Indian official formats ready for instant customization"
                : "तुरंत उपयोग के लिए प्रमाणित भारतीय सरकारी एवं विधिक प्रारूप"}
            </p>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCat("all")}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              selectedCat === "all"
                ? "bg-navy-900 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {isEn ? `All Templates (${templates.length})` : `सभी टेम्पलेट (${templates.length})`}
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedCat === cat.id
                  ? "bg-navy-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="text-sky-500">{ICON_MAP[cat.icon] || <FileText className="h-4 w-4" />}</span>
              <span>{isEn ? cat.name_en : cat.name_hi}</span>
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            {isEn
              ? "No matching template found. Try another keyword or open Studio."
              : "कोई मिलता-जुलता टेम्पलेट नहीं मिला। दूसरा शब्द खोजें या सीधे ड्राफ्ट स्टूडियो खोलें।"}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-card"
              >
                <div>
                  <div className="mb-2 inline-block rounded-md bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                    {tpl.fields.length} {isEn ? "Fields" : "विवरण बॉक्स"}
                  </div>
                  <h3 className="text-base font-bold text-navy-900">
                    {isEn ? tpl.title_en : tpl.title_hi}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    {isEn ? tpl.description_en : tpl.description_hi}
                  </p>
                </div>

                <button
                  onClick={() => onSelectTemplate(tpl.id)}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-600"
                >
                  <span>{isEn ? "Draft Now" : "अभी पत्र बनाएं"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Plans Section */}
      <section className="mx-auto max-w-5xl px-4">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isEn ? "Citizen Starter" : "निःशुल्क योजना"}
            </div>
            <div className="mt-2 text-2xl font-bold text-navy-900">₹0</div>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>
                  {settings.free_daily_limit}{" "}
                  {isEn ? "AI Legal Drafts included" : "AI सरकारी व विधिक ड्राफ्ट शामिल"}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>{isEn ? "All 12 Indian Languages" : "सभी 12 भारतीय भाषाओं में ड्राफ्टिंग"}</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>{isEn ? "A4 Print PDF & Word (.docx) Export" : "A4 PDF प्रिंट और Word (.docx) डाउनलोड"}</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border-2 border-sky-500 bg-navy-900 p-6 text-white shadow-card">
            <div className="inline-block rounded-full bg-sky-500/20 px-3 py-0.5 text-xs font-bold text-sky-300">
              {isEn ? "Pro / CSC & Advocate Plan" : "प्रो / जनसेवा केंद्र व अधिवक्ता प्लान"}
            </div>
            <div className="mt-2 text-2xl font-bold">
              ₹{settings.premium_price_inr}{" "}
              <span className="text-xs font-normal text-slate-400">/ month</span>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sky-400" />
                <span>
                  {settings.premium_monthly_limit}{" "}
                  {isEn ? "Monthly AI Drafts + Priority Speed" : "मासिक AI ड्राफ्ट्स + तेज़ प्रोसेसिंग"}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sky-400" />
                <span>{isEn ? "Cloud Saved Document Vault" : "सुरक्षित क्लाउड दस्तावेज़ लाइब्रेरी"}</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sky-400" />
                <span>{isEn ? "Zero Ads & Instant Re-editing" : "विज्ञापन-मुक्त अनुभव और तुरंत पुनः संपादन"}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Testimonials & Public Feedback */}
      <section className="mx-auto max-w-6xl px-4">
        {testimonials.length > 0 && (
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            {testimonials.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
                <div className="mb-2 flex items-center gap-1 text-amber-400">
                  {Array.from({ length: item.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-xs leading-relaxed text-slate-600">"{item.comment}"</p>
                <div className="mt-3 text-xs font-bold text-navy-900">
                  {item.author_name}{" "}
                  <span className="font-normal text-slate-400">• {item.role_label}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleFeedback}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"
        >
          <h3 className="text-base font-bold text-navy-900">
            {isEn ? "Suggest a Template or Share Feedback" : "नया टेम्पलेट सुझाएं या अपना अनुभव लिखें"}
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={fbName}
              onChange={(e) => setFbName(e.target.value)}
              placeholder={isEn ? "Your Name" : "आपका नाम"}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
            />
            <input
              type="text"
              value={fbRole}
              onChange={(e) => setFbRole(e.target.value)}
              placeholder={isEn ? "Role (e.g. Student, CSC, Advocate)" : "परिचय (जैसे: छात्र, जनसेवा केंद्र, नागरिक)"}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
            />
          </div>
          <textarea
            required
            rows={2}
            value={fbMessage}
            onChange={(e) => setFbMessage(e.target.value)}
            placeholder={
              isEn
                ? "Write your feedback or request a new application format..."
                : "अपना सुझाव या किसी नए प्रार्थना पत्र की मांग यहां लिखें..."
            }
            className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-sky-500"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-emerald-600">{fbStatus}</span>
            <button
              type="submit"
              disabled={submittingFb}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-600 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{isEn ? "Submit" : "भेजें"}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
  
