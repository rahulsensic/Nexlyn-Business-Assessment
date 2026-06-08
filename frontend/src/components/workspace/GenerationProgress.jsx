import React from "react";
import { Check, Loader2, Circle, AlertTriangle } from "lucide-react";

const SECTION_DEFS = [
  { key: "executive_summary", title: "Executive Summary" },
  { key: "flowchart", title: "Process Flow Diagram" },
  { key: "sop", title: "SOP Document" },
  { key: "checklist", title: "Checklist" },
  { key: "roles", title: "Roles & Responsibilities" },
  { key: "risks", title: "Risk Analysis" },
  { key: "recommendations", title: "Process Improvement Recommendations" },
];

function StatusIcon({ state }) {
  if (state === "done") return <Check className="h-4 w-4 text-primary" />;
  if (state === "running") return <Loader2 className="h-4 w-4 text-primary animate-spin" />;
  if (state === "error") return <AlertTriangle className="h-4 w-4 text-red-400" />;
  return <Circle className="h-3.5 w-3.5 text-muted-foreground" />;
}

export default function GenerationProgress({ progress }) {
  const total = SECTION_DEFS.length;
  const done = SECTION_DEFS.filter((s) => progress[s.key] === "done").length;
  const pct = Math.round((done / total) * 100);

  return (
    <div
      className="border border-border rounded-md bg-card/40 p-8 sm:p-10"
      data-testid="generating-indicator"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-primary mb-2">
            Generation in progress
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl text-white tracking-tight">
            Architecting your process…
          </h2>
          <p className="mt-2 text-sm text-muted-foreground max-w-xl">
            Claude Sonnet 4.5 is structuring your inputs into six executive-ready
            documents in parallel. Typically 30&ndash;60 seconds end-to-end.
          </p>
        </div>
        <div className="text-right">
          <div className="font-serif text-3xl text-primary">{done}/{total}</div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Sections complete</div>
        </div>
      </div>

      <div className="h-1 w-full bg-muted rounded-full overflow-hidden mb-8">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="space-y-2">
        {SECTION_DEFS.map((s, idx) => {
          const state = progress[s.key] || "queued";
          return (
            <li
              key={s.key}
              data-testid={`progress-${s.key}`}
              className={`flex items-center justify-between gap-4 border border-border rounded-md px-4 py-3 ${
                state === "done" ? "bg-background" : "bg-card/60"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[11px] font-mono text-muted-foreground w-6">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className={`text-sm ${state === "done" ? "text-white" : "text-foreground/80"}`}>
                  {s.title}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  {state === "done"
                    ? "Done"
                    : state === "running"
                    ? "Generating"
                    : state === "error"
                    ? "Failed"
                    : "Queued"}
                </span>
                <StatusIcon state={state} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
