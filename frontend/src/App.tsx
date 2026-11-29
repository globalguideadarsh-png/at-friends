import React, { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { Navbar, ActiveView } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { StudioPage } from "./pages/StudioPage";
import { LibraryPage } from "./pages/LibraryPage";
import { AuthPage } from "./pages/AuthPage";
import { AdminPage } from "./pages/AdminPage";
import { SavedDocument } from "./types";

const AppShell: React.FC = () => {
  const { loading } = useApp();
  const [activeView, setActiveView] = useState<ActiveView>("home");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [editingDoc, setEditingDoc] = useState<SavedDocument | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-navy-900 border-t-sky-400" />
          <p className="mt-3 text-xs font-semibold text-slate-600">Loading AT Friends...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={activeView}
        setActiveView={(v) => {
          if (v !== "studio") setEditingDoc(null);
          setActiveView(v);
        }}
      />

      <main className="flex-1">
        {activeView === "home" && (
          <HomePage
            onSelectTemplate={(tplId) => {
              setEditingDoc(null);
              setSelectedTemplateId(tplId);
              setActiveView("studio");
            }}
            onStartBlank={() => {
              setEditingDoc(null);
              setSelectedTemplateId(null);
              setActiveView("studio");
            }}
          />
        )}

        {activeView === "studio" && (
          <StudioPage
            initialTemplateId={selectedTemplateId}
            initialDraft={
              editingDoc
                ? {
                    id: editingDoc.id,
                    title: editingDoc.title,
                    content: editingDoc.content,
                    language: editingDoc.language,
                    templateId: editingDoc.template_id
                  }
                : null
            }
            onBack={() => setActiveView("home")}
            onRequireAuth={() => setActiveView("auth")}
          />
        )}

        {activeView === "library" && (
          <LibraryPage
            onEditDocument={(doc) => {
              setEditingDoc(doc);
              setActiveView("studio");
            }}
            onBack={() => setActiveView("home")}
          />
        )}

        {activeView === "auth" && (
          <AuthPage
            onSuccess={() => setActiveView("library")}
            onBack={() => setActiveView("home")}
          />
        )}

        {activeView === "admin" && <AdminPage onExit={() => setActiveView("home")} />}
      </main>

      <Footer onOpenAdmin={() => setActiveView("admin")} />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
        }
