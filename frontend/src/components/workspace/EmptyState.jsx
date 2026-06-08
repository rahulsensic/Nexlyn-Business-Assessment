import React from "react";
import { FileText, ListChecks, Users, ShieldAlert, Lightbulb, BookOpen, GitBranch } from "lucide-react";

const samples = [
  { icon: BookOpen, label: "Executive Summary", desc: "Board-ready overview, scope, owner, strategic value" },
  { icon: GitBranch, label: "Process Flow Diagram", desc: "Auto-generated Mermaid flowchart of the happy-path" },
  { icon: FileText, label: "Standard Operating Procedure", desc: "Purpose, scope, step-by-step, KPIs, expected outcomes" },
  { icon: ListChecks, label: "Operational Checklist", desc: "Actionable, verifiable checklist version" },
  { icon: Users, label: "Roles & Responsibilities", desc: "RACI-style accountability across handoffs" },
  { icon: ShieldAlert, label: "Risk Analysis", desc: "Bottlenecks, missing steps, concrete mitigations" },
  { icon: Lightbulb, label: "Improvement Recommendations", desc: "Concrete, implementation-ready actions" },
];

export default function EmptyState() {
  return (
    <div className="mt-12 border-t border-border pt-8">
      <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-4">
        What you&apos;ll receive after generation
      </div>
      <div className="grid sm:grid-cols-2 gap-3" data-testid="output-preview">
        {samples.map((s) => (
          <div
            key={s.label}
            className="flex items-start gap-3 border border-border rounded-md p-4 bg-card/40"
          >
            <s.icon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-white">{s.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{s.desc}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 text-[11px] text-muted-foreground">
        <span className="text-foreground/80">Sample process description:</span>{" "}
        <span className="italic">
          “When a lead submits a form, create a CRM contact, assign a sales rep,
          send a welcome email, and schedule a follow-up within 24 hours.”
        </span>{" "}
        Treat the inputs as guidance — paste your own.
      </div>
    </div>
  );
}
