import React, { useEffect, useState } from "react";
import {
  FileText,
  Trash2,
  Edit3,
  Download,
  Clock,
  ArrowLeft,
  AlertTriangle
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { apiRequest } from "../lib/api";
import { downloadAsDocx } from "../lib/exporter";
import { SavedDocument } from "../types";

interface LibraryPageProps {
  onEditDocument: (doc: SavedDocument) => void;
  onBack: () => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({ onEditDocument, onBack }) => {
  const { user, language, logoutUser } = useApp();
  const isEn = language === "en";

  const [docs, setDocs] = useState<SavedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadDocs = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ documents: SavedDocument[] }>("/api/documents");
      setDocs(res.documents || []);
    } catch (err: any) {
      setError(err.message || "Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleDeleteDoc = async (id: string) => {
    if (!window.confirm(isEn ? "Delete this saved document?" : "क्या आप इस दस्तावेज़ को हटाना चाहते हैं?")) {
      return;
    }
    try {
      await apiRequest(`/api/documents/${id}`, { method: "DELETE" });
      setDocs((prev) => prev.filter((d) => d.id !== id));
    } catch (err: any) {
      alert(err.message || "Delete failed");
    }
  };

  const handleDeleteAccount = async () => {
    const ok = window.confirm(
      isEn
        ? "Permanently delete your account and ALL saved documents? This cannot be undone."
        : "क्या आप अपना खाता और सभी सेव किए गए दस्तावेज़ हमेशा के लिए हटाना चाहते हैं? यह वापस नहीं आ सकेगा।"
    );
    if (!ok) return;

    setDeletingAccount(true);
    try {
      await apiRequest("/api/account", { method: "DELETE" });
      await logoutUser();
      onBack();
    } catch (err: any) {
      alert(err.message || "Failed to delete account");
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isEn ? "Back" : "वापस"}</span>
        </button>

        {user && (
          <div className="text-right">
            <div className="text-sm font-bold text-navy-900">{user.display_name}</div>
            <div className="text-xs text-slate-500">
              {user.identifier} • {isEn ? "Credits:" : "शेष क्रेडिट्स:"} {user.credits_remaining}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
        <h2 className="text-lg font-bold text-navy-900">
          {isEn ? "My Saved Documents Vault" : "मेरे सुरक्षित दस्तावेज़"}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {isEn
            ? "Auto-protected private storage. Open any draft to edit or export as Word (.docx)."
            : "आपका निजी क्लाउड वॉल्ट। किसी भी पत्र को दोबारा खोलें, बदलें या Word (.docx) में डाउनलोड करें।"}
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>
        )}

        {loading ? (
          <div className="py-10 text-center text-xs text-slate-400">
            {isEn ? "Loading your documents..." : "दस्तावेज़ लोड हो रहे हैं..."}
          </div>
        ) : docs.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-8 text-center">
            <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            <div className="text-xs font-semibold text-slate-600">
              {isEn ? "No saved documents yet." : "अभी तक कोई दस्तावेज़ सेव नहीं किया गया है।"}
            </div>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-sky-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-700">
                      {doc.language}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" />
                      {doc.updated_at.slice(0, 10)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-navy-900 line-clamp-1">
                    {doc.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{doc.content}</p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => onEditDocument(doc)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-600"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{isEn ? "Open & Edit" : "खोलें"}</span>
                  </button>
                  <button
                    onClick={() => downloadAsDocx(doc.title, doc.content, doc.language === "ur")}
                    title="Download Word"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteDoc(doc.id)}
                    title="Delete"
                    className="rounded-lg border border-slate-200 p-1.5 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Privacy & Account Deletion Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200/70 bg-red-50/40 p-4">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <span>
            {isEn
              ? "Privacy Control: Permanently erase your account and stored drafts anytime."
              : "डेटा गोपनीयता नियंत्रण: आप जब चाहें अपना खाता व सभी दस्तावेज़ स्थायी रूप से हटा सकते हैं।"}
          </span>
        </div>
        <button
          onClick={handleDeleteAccount}
          disabled={deletingAccount}
          className="rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-600 hover:text-white disabled:opacity-50"
        >
          {deletingAccount ? "..." : isEn ? "Delete Account" : "खाता हटाएं"}
        </button>
      </div>
    </div>
  );
};
    
