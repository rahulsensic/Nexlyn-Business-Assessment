import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu, X, ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/Brand";
import Sidebar from "@/components/workspace/Sidebar";
import InputForm from "@/components/workspace/InputForm";
import ReportView from "@/components/workspace/ReportView";
import EmptyState from "@/components/workspace/EmptyState";
import GenerationProgress from "@/components/workspace/GenerationProgress";
import { api } from "@/lib/api";
import { toast } from "sonner";

const SECTION_KEYS = [
  "executive_summary",
  "flowchart",
  "sop",
  "checklist",
  "roles",
  "risks",
  "recommendations",
];

const initialProgress = () =>
  Object.fromEntries(SECTION_KEYS.map((k) => [k, "queued"]));

export default function Workspace() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(initialProgress);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pollRef = useRef(null);

  useEffect(
    () => () => {
      if (pollRef.current) clearInterval(pollRef.current);
    },
    []
  );

  const startPolling = (jobId) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const { data } = await api.get(`/generate/${jobId}`);
        if (data.progress) setProgress(data.progress);
        if (data.status === "done") {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setReport(data.report);
          setLoading(false);
          toast.success("Process architecture generated.");
        } else if (data.status === "error") {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setLoading(false);
          toast.error(data.error || "Generation failed.");
        }
      } catch (e) {
        console.error(e);
      }
    }, 2000);
  };

  const handleGenerate = async (payload) => {
    setLoading(true);
    setReport(null);
    setProgress(initialProgress());
    try {
      const { data } = await api.post("/generate", payload);
      if (!data?.job_id) throw new Error("No job id");
      startPolling(data.job_id);
    } catch (e) {
      console.error(e);
      const msg = e?.response?.data?.detail || "Failed to start generation.";
      toast.error(typeof msg === "string" ? msg : "Failed to start generation.");
      setLoading(false);
    }
  };

  const reset = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setReport(null);
    setLoading(false);
    setProgress(initialProgress());
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex" data-testid="workspace-page">
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-border flex-col">
        <Sidebar />
      </aside>

      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-background border-r border-border flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <Wordmark small />
              <button
                onClick={() => setMobileNavOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1"
                data-testid="close-mobile-nav"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <Sidebar onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0 flex flex-col">
        <header className="border-b border-border">
          <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                className="lg:hidden text-muted-foreground hover:text-foreground p-1 -ml-1"
                onClick={() => setMobileNavOpen(true)}
                data-testid="open-mobile-nav"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link to="/" className="lg:hidden">
                <Wordmark small />
              </Link>
              <div className="hidden lg:block min-w-0">
                <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Module
                </div>
                <h1 className="font-serif text-xl text-white truncate">Process Architect</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(report || loading) && (
                <button
                  onClick={reset}
                  className="inline-flex items-center gap-1.5 text-sm border border-border rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  data-testid="new-process-button"
                >
                  <ArrowLeft className="h-4 w-4" />
                  New process
                </button>
              )}
              <Link
                to="/"
                className="hidden sm:inline text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground transition-colors"
              >
                Exit
              </Link>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 lg:py-10">
            {!report && !loading && (
              <>
                <div className="mb-8">
                  <div className="text-[11px] uppercase tracking-[0.2em] text-primary mb-2">
                    Blank workspace
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl text-white tracking-tight">
                    Describe the process you want documented.
                  </h2>
                  <p className="mt-3 text-sm text-muted-foreground max-w-2xl leading-relaxed">
                    Provide as much or as little structure as you have. The AI will
                    architect a complete SOP, checklist, roles matrix, risk
                    analysis, and improvement plan.
                  </p>
                </div>
                <InputForm onSubmit={handleGenerate} loading={loading} />
                <EmptyState />
              </>
            )}

            {loading && <GenerationProgress progress={progress} />}

            {report && !loading && <ReportView report={report} />}
          </div>
        </div>
      </main>
    </div>
  );
}
