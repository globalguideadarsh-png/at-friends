import React, { useState } from "react";
import {
  ShieldCheck,
  BarChart3,
  Layers,
  FilePlus2,
  Users,
  MessageSquare,
  Settings,
  ScrollText,
  LogOut,
  Plus,
  Trash2,
  Save,
  CheckCircle,
  Lock
} from "lucide-react";
import { apiRequest, setCsrfToken } from "../lib/api";
import { useApp } from "../context/AppContext";
import { Category, DocumentTemplate, SiteSettings } from "../types";

type AdminTab =
  | "overview"
  | "analytics"
  | "categories"
  | "templates"
  | "builder"
  | "users"
  | "feedback"
  | "plans"
  | "branding"
  | "audit";

export const AdminPage: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const { refreshConfig } = useApp();
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);

  const [catNameHi, setCatNameHi] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catIcon, setCatIcon] = useState("file-text");

  const [tplCatId, setTplCatId] = useState("");
  const [tplTitleHi, setTplTitleHi] = useState("");
  const [tplTitleEn, setTplTitleEn] = useState("");
  const [tplDescHi, setTplDescHi] = useState("");
  const [tplDescEn, setTplDescEn] = useState("");
  const [tplPrompt, setTplPrompt] = useState("");
  const [tplFields, setTplFields] = useState<
    Array<{
      field_key: string;
      label_hi: string;
      label_en: string;
      field_type: "text" | "textarea" | "date" | "select" | "number";
      placeholder_hi: string;
      placeholder_en: string;
      options: string;
      is_required: number;
    }>
  >([
    {
      field_key: "applicant_name",
      label_hi: "प्रार्थी का पूरा नाम",
      label_en: "Applicant Full Name",
      field_type: "text",
      placeholder_hi: "पूरा नाम लिखें",
      placeholder_en: "Enter full name",
      options: "",
      is_required: 1
    }
  ]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadBootstrap = async () => {
    const data = await apiRequest<any>("/api/admin/bootstrap");
    if (data.csrfToken) setCsrfToken(data.csrfToken);
    setSettingsForm(data.settings);
    setCategories(data.categories || []);
    setTemplates(data.templates || []);
    setUsers(data.users || []);
    setFeedback(data.feedback || []);
    setAuditLogs(data.auditLogs || []);
    setAnalytics(data.analytics || null);
    if (!tplCatId && data.categories?.length) {
      setTplCatId(data.categories[0].id);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoginLoading(true);
    try {
      const res = await apiRequest<{ authenticated: boolean; csrfToken: string }>("/api/admin/login", {
        method: "POST",
        body: { password }
      });
      if (res.authenticated) {
        setCsrfToken(res.csrfToken);
        setAuthenticated(true);
        setPassword("");
        await loadBootstrap();
      }
    } catch (err: any) {
      setError(err.message || "Invalid owner password");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await apiRequest("/api/admin/logout", { method: "POST" }).catch(() => {});
    setCsrfToken("");
    setAuthenticated(false);
    onExit();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      await apiRequest("/api/admin/settings", { method: "PUT", body: settingsForm });
      await refreshConfig();
      await loadBootstrap();
      showToast("Settings & Branding Live Updated!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameHi.trim() || !catNameEn.trim()) return;
    try {
      await apiRequest("/api/admin/categories", {
        method: "POST",
        body: {
          name_hi: catNameHi,
          name_en: catNameEn,
          description_hi: catNameHi,
          description_en: catNameEn,
          icon: catIcon,
          sort_order: categories.length + 1
        }
      });
      setCatNameHi("");
      setCatNameEn("");
      await refreshConfig();
      await loadBootstrap();
      showToast("New Category Added!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm("Delete this category and its templates?")) return;
    await apiRequest(`/api/admin/categories/${id}`, { method: "DELETE" });
    await refreshConfig();
    await loadBootstrap();
    showToast("Category Deleted");
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/api/admin/templates", {
        method: "POST",
        body: {
          category_id: tplCatId,
          title_hi: tplTitleHi,
          title_en: tplTitleEn,
          description_hi: tplDescHi,
          description_en: tplDescEn,
          system_prompt: tplPrompt,
          fields: tplFields.map((f) => ({
            ...f,
            options:
              f.field_type === "select"
                ? f.options
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                : []
          }))
        }
      });
      setTplTitleHi("");
      setTplTitleEn("");
      setTplDescHi("");
      setTplDescEn("");
      setTplPrompt("");
      await refreshConfig();
      await loadBootstrap();
      setActiveTab("templates");
      showToast("Template Published Live!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!window.confirm("Delete this template permanently?")) return;
    await apiRequest(`/api/admin/templates/${id}`, { method: "DELETE" });
    await refreshConfig();
    await loadBootstrap();
    showToast("Template Deleted");
  };

  const handleToggleFeedback = async (id: string, current: number) => {
    await apiRequest(`/api/admin/feedback/${id}`, {
      method: "PUT",
      body: { is_public_approved: current === 1 ? 0 : 1 }
    });
    await refreshConfig();
    await loadBootstrap();
    showToast("Feedback Status Updated");
  };

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-slate-200 bg-navy-900 p-7 text-white shadow-card">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">Owner Control Console</h1>
          <p className="mt-1 text-xs text-slate-400">
            Protected by PBKDF2-SHA256 & HttpOnly Strict Session Security.
          </p>

          {error && (
            <div className="mt-4 rounded-xl bg-red-500/20 p-3 text-xs text-red-200">{error}</div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div className="flex items-center rounded-xl border border-slate-700 bg-slate-800/80 px-3">
              <Lock className="h-4 w-4 text-sky-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Master Owner Password"
                className="w-full bg-transparent px-3 py-3 text-xs text-white outline-none"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onExit}
                className="w-1/3 rounded-xl border border-slate-700 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loginLoading}
                className="w-2/3 rounded-xl bg-sky-500 py-2.5 text-xs font-bold text-navy-950 hover:bg-sky-400 disabled:opacity-50"
              >
                {loginLoading ? "Verifying..." : "Unlock Console"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
      }
    const TABS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "1. Overview", icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: "analytics", label: "2. Analytics", icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: "categories", label: "3. Categories", icon: <Layers className="h-3.5 w-3.5" /> },
    { id: "templates", label: "4. Templates", icon: <FilePlus2 className="h-3.5 w-3.5" /> },
    { id: "builder", label: "5. Field Builder", icon: <Plus className="h-3.5 w-3.5" /> },
    { id: "users", label: "6. Users", icon: <Users className="h-3.5 w-3.5" /> },
    { id: "feedback", label: "7. Feedback", icon: <MessageSquare className="h-3.5 w-3.5" /> },
    { id: "plans", label: "8. Plans & Limits", icon: <Settings className="h-3.5 w-3.5" /> },
    { id: "branding", label: "9. Site Settings", icon: <Settings className="h-3.5 w-3.5" /> },
    { id: "audit", label: "10. Audit Logs", icon: <ScrollText className="h-3.5 w-3.5" /> }
  ];

  const stats = analytics?.stats || {};

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-900 p-4 text-white">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-sky-400" />
          <div>
            <div className="text-sm font-bold">AT Friends — Owner Admin SaaS Console</div>
            <div className="text-[11px] text-slate-400">Live Database & No-Code Platform Control</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white">
          <CheckCircle className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              activeTab === t.id
                ? "bg-navy-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Total Registered Users</div>
            <div className="mt-1 text-2xl font-bold text-navy-900">{stats.total_users ?? 0}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Total AI Drafts Generated</div>
            <div className="mt-1 text-2xl font-bold text-sky-600">{stats.total_ai_requests ?? 0}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Saved Cloud Documents</div>
            <div className="mt-1 text-2xl font-bold text-emerald-600">{stats.total_saved_docs ?? 0}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Estimated Groq API Cost</div>
            <div className="mt-1 text-2xl font-bold text-slate-800">
              ${Number(stats.total_ai_cost_usd || 0).toFixed(4)}
            </div>
          </div>
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-navy-900">Language Usage Breakdown</h3>
            <div className="mt-3 space-y-2 text-xs">
              {(analytics?.langBreakdown || []).map((l: any) => (
                <div key={l.language} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-bold uppercase">{l.language}</span>
                  <span>{l.count} drafts</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-navy-900">Most Popular Templates</h3>
            <div className="mt-3 space-y-2 text-xs">
              {(analytics?.popularTemplates || []).map((p: any, idx: number) => (
                <div key={idx} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span>{p.title_hi || p.title_en}</span>
                  <span className="font-bold text-sky-700">{p.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "categories" && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <form onSubmit={handleCreateCategory} className="grid gap-3 sm:grid-cols-4">
            <input type="text" required value={catNameHi} onChange={(e) => setCatNameHi(e.target.value)} placeholder="श्रेणी का नाम (हिंदी)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            <input type="text" required value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} placeholder="Category Name (English)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            <select value={catIcon} onChange={(e) => setCatIcon(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">
              <option value="landmark">Govt (Landmark)</option>
              <option value="shield">Police (Shield)</option>
              <option value="scale">Court (Scale)</option>
              <option value="credit-card">Bank (Card)</option>
              <option value="building">Tehsil (Building)</option>
              <option value="graduation-cap">Education (Cap)</option>
              <option value="file-text">General (Document)</option>
            </select>
            <button type="submit" className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-sky-600">+ Add Category</button>
          </form>
          <div className="divide-y divide-slate-100">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5 text-xs">
                <div><span className="font-bold text-navy-900">{c.name_hi}</span> • <span className="text-slate-500">{c.name_en}</span></div>
                <button onClick={() => handleDeleteCategory(c.id)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "templates" && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-navy-900">Active Document Templates ({templates.length})</h3>
            <button onClick={() => setActiveTab("builder")} className="rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white">+ Create New Template</button>
          </div>
          <div className="divide-y divide-slate-100">
            {templates.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <div className="font-bold text-navy-900">{t.title_hi}</div>
                  <div className="text-slate-500">{t.title_en} • {t.fields.length} fields</div>
                </div>
                <button onClick={() => handleDeleteTemplate(t.id)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "builder" && (
        <form onSubmit={handleCreateTemplate} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-navy-900">No-Code Template & Dynamic Field Builder</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <select required value={tplCatId} onChange={(e) => setTplCatId(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs">
              {categories.map((c) => (<option key={c.id} value={c.id}>{c.name_hi} ({c.name_en})</option>))}
            </select>
            <input type="text" required value={tplTitleHi} onChange={(e) => setTplTitleHi(e.target.value)} placeholder="शीर्षक (हिंदी में)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            <input type="text" required value={tplTitleEn} onChange={(e) => setTplTitleEn(e.target.value)} placeholder="Title (in English)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input type="text" required value={tplDescHi} onChange={(e) => setTplDescHi(e.target.value)} placeholder="संक्षिप्त विवरण (हिंदी)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            <input type="text" required value={tplDescEn} onChange={(e) => setTplDescEn(e.target.value)} placeholder="Short Description (English)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
          </div>
          <textarea required rows={3} value={tplPrompt} onChange={(e) => setTplPrompt(e.target.value)} placeholder="AI Drafting Instruction..." className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Form Input Fields</span>
              <button type="button" onClick={() => setTplFields((prev) => [...prev, { field_key: `field_${prev.length + 1}`, label_hi: "", label_en: "", field_type: "text", placeholder_hi: "", placeholder_en: "", options: "", is_required: 1 }])} className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700">+ Add Field</button>
            </div>
            {tplFields.map((f, i) => (
              <div key={i} className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4">
                <input type="text" required value={f.label_hi} onChange={(e) => { const copy = [...tplFields]; copy[i].label_hi = e.target.value; setTplFields(copy); }} placeholder="लेबल (हिंदी)" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <input type="text" required value={f.label_en} onChange={(e) => { const copy = [...tplFields]; copy[i].label_en = e.target.value; copy[i].field_key = e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "_") || `field_${i + 1}`; setTplFields(copy); }} placeholder="Label (English)" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs" />
                <select value={f.field_type} onChange={(e) => { const copy = [...tplFields]; copy[i].field_type = e.target.value as any; setTplFields(copy); }} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
                  <option value="text">Text Box</option>
                  <option value="textarea">Multi-line Box</option>
                  <option value="date">Date</option>
                  <option value="number">Number</option>
                  <option value="select">Dropdown</option>
                </select>
                <button type="button" onClick={() => setTplFields((prev) => prev.filter((_, idx) => idx !== i))} className="rounded-lg border border-red-200 bg-white px-2 py-1.5 text-xs font-semibold text-red-600">Remove</button>
              </div>
            ))}
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"><Save className="h-4 w-4" /><span>Publish Template Live</span></button>
        </form>
      )}

      {activeTab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-2">Name</th><th className="py-2">Mobile / Email</th><th className="py-2">Plan</th><th className="py-2">Credits</th><th className="py-2">Drafts</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (<tr key={u.id}><td className="py-2.5 font-semibold">{u.display_name}</td><td className="py-2.5">{u.identifier}</td><td className="py-2.5 uppercase">{u.plan_tier}</td><td className="py-2.5">{u.credits_remaining}</td><td className="py-2.5">{u.total_documents_created}</td></tr>))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "feedback" && (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5">
          {feedback.map((fb) => (
            <div key={fb.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs">
              <div><div className="font-bold text-navy-900">{fb.author_name} ({fb.role_label})</div><p className="mt-0.5 text-slate-600">{fb.message}</p></div>
              <button onClick={() => handleToggleFeedback(fb.id, fb.is_public_approved)} className={`shrink-0 rounded-lg px-3 py-1.5 font-bold ${fb.is_public_approved === 1 ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{fb.is_public_approved === 1 ? "Approved on Home" : "Approve Public"}</button>
            </div>
          ))}
        </div>
      )}

      {(activeTab === "plans" || activeTab === "branding") && settingsForm && (
        <form onSubmit={handleSaveSettings} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-bold">Platform Name</label><input type="text" value={settingsForm.app_name} onChange={(e) => setSettingsForm({ ...settingsForm, app_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
            <div><label className="mb-1 block text-xs font-bold">Tagline</label><input type="text" value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
            <div><label className="mb-1 block text-xs font-bold">Free Plan Credits</label><input type="number" value={settingsForm.free_daily_limit} onChange={(e) => setSettingsForm({ ...settingsForm, free_daily_limit: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
            <div><label className="mb-1 block text-xs font-bold">Premium Price (INR ₹)</label><input type="number" value={settingsForm.premium_price_inr} onChange={(e) => setSettingsForm({ ...settingsForm, premium_price_inr: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
          </div>
          <div><label className="mb-1 block text-xs font-bold">Top Announcement Banner</label><input type="text" value={settingsForm.banner_text} onChange={(e) => setSettingsForm({ ...settingsForm, banner_text: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-xs font-bold">Legal Disclaimer Text</label><textarea rows={2} value={settingsForm.disclaimer_text} onChange={(e) => setSettingsForm({ ...settingsForm, disclaimer_text: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" /></div>
          <label className="flex items-center gap-2 text-xs font-bold text-red-600"><input type="checkbox" checked={settingsForm.maintenance_mode === 1} onChange={(e) => setSettingsForm({ ...settingsForm, maintenance_mode: e.target.checked ? 1 : 0 })} /><span>Enable Emergency Maintenance Mode (Pause AI Generation)</span></label>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"><Save className="h-4 w-4" /><span>Save Changes Live</span></button>
        </form>
      )}

      {activeTab === "audit" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-2">Time</th><th className="py-2">Action</th><th className="py-2">Entity</th><th className="py-2">IP Hash</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (<tr key={log.id}><td className="py-2">{log.created_at}</td><td className="py-2 font-bold">{log.action}</td><td className="py-2">{log.entity_type}</td><td className="py-2 font-mono text-slate-400">{log.ip_hash}</td></tr>))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
            
