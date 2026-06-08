import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, FileText, ListChecks, Users, ShieldAlert, Lightbulb, BookOpen } from "lucide-react";
import { Wordmark } from "@/components/Brand";

const features = [
  {
    icon: BookOpen,
    title: "Executive Summary",
    desc: "Board-ready overview that frames purpose, scope, and strategic value of formalising the process.",
  },
  {
    icon: FileText,
    title: "Standard Operating Procedure",
    desc: "Step-by-step procedure with purpose, scope, owner, KPIs and expected outcomes.",
  },
  {
    icon: ListChecks,
    title: "Operational Checklist",
    desc: "Actionable checklist version of the SOP your team can execute against on day one.",
  },
  {
    icon: Users,
    title: "Roles & Responsibilities",
    desc: "RACI-style matrix that maps accountability across every stage and handoff.",
  },
  {
    icon: ShieldAlert,
    title: "Risk Analysis",
    desc: "Identifies missing steps, bottlenecks and compliance risks with concrete mitigations.",
  },
  {
    icon: Lightbulb,
    title: "Improvement Recommendations",
    desc: "Practical, implementation-focused recommendations for efficiency and scale.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="landing-page">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <Wordmark />
          <nav className="flex items-center gap-6">
            <a
              href="#features"
              className="hidden sm:inline text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#how"
              className="hidden sm:inline text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              How it works
            </a>
            <Link
              to="/workspace"
              data-testid="header-open-workspace"
              className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground hover:bg-[#E5B535] transition-colors rounded-md px-3.5 py-2 text-sm font-semibold"
            >
              Open Workspace
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 10%, #D4A017 0, transparent 40%), radial-gradient(circle at 80% 60%, #D4A017 0, transparent 30%)",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 pt-20 pb-24 lg:pt-28 lg:pb-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 border border-border bg-card px-3 py-1 rounded-full text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-8">
              <span className="h-1.5 w-1.5 bg-primary rounded-full" />
              Nexlyn Process Architect™
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight text-white">
              Engineer the operating system
              <span className="block italic text-primary/90">of your business.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Transform undocumented business processes into structured SOPs,
              checklists, roles, risk analysis and improvement plans &mdash; engineered
              by an AI trained to think like a senior operations consultant.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                to="/workspace"
                data-testid="hero-start-button"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-[#E5B535] transition-colors rounded-md px-5 py-3 text-sm font-semibold"
              >
                Architect a process
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 border border-border text-foreground hover:bg-muted transition-colors rounded-md px-5 py-3 text-sm font-medium"
              >
                See what gets generated
              </a>
            </div>
            <div className="mt-12 grid grid-cols-3 max-w-xl gap-8 text-left">
              {[
                ["6", "Documents per run"],
                ["~30s", "Generation time"],
                ["0", "Templates needed"],
              ].map(([k, v]) => (
                <div key={v}>
                  <div className="font-serif text-2xl sm:text-3xl text-primary">{k}</div>
                  <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground mt-1">{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-border bg-card/30">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <div className="text-[11px] uppercase tracking-[0.2em] text-primary mb-3">Output</div>
            <h2 className="font-serif text-3xl sm:text-4xl text-white tracking-tight">
              A complete operational dossier &mdash; from one description.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Every generation produces six executive-ready documents. No templates,
              no editing maze, no AI fluff. Just deployable operational documentation.
            </p>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border rounded-md overflow-hidden">
            {features.map((f) => (
              <div
                key={f.title}
                className="bg-background p-7 hover:bg-card transition-colors"
                data-testid={`feature-${f.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <f.icon className="h-5 w-5 text-primary" />
                <div className="mt-5 font-serif text-xl text-white">{f.title}</div>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="text-[11px] uppercase tracking-[0.2em] text-primary mb-3">Workflow</div>
          <h2 className="font-serif text-3xl sm:text-4xl text-white tracking-tight max-w-2xl">
            Three minutes from messy notes to a documented operation.
          </h2>
          <div className="mt-12 grid md:grid-cols-3 gap-10">
            {[
              {
                n: "01",
                t: "Describe the process",
                d: "Type the process name, department, owner, and a free-form description &mdash; even unstructured notes work.",
              },
              {
                n: "02",
                t: "AI engineers the artefacts",
                d: "Claude Sonnet 4.5, prompted as a senior operations consultant, structures the inputs into six deliverables.",
              },
              {
                n: "03",
                t: "Copy or export",
                d: "Copy any section, copy the entire report, or export a polished PDF ready for your operations binder.",
              },
            ].map((s) => (
              <div key={s.n} className="border-t border-border pt-6">
                <div className="font-serif text-2xl text-primary">{s.n}</div>
                <div className="mt-3 font-serif text-xl text-white">{s.t}</div>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-card/30">
        <div className="max-w-7xl mx-auto px-6 py-20 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl sm:text-4xl text-white tracking-tight">
              Document an operation &mdash; properly &mdash; in the next ten minutes.
            </h2>
            <p className="mt-4 text-muted-foreground">
              No templates. No demo data. Open a blank workspace and architect your
              first process now.
            </p>
          </div>
          <Link
            to="/workspace"
            data-testid="footer-cta-button"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-[#E5B535] transition-colors rounded-md px-5 py-3 text-sm font-semibold w-fit"
          >
            Open Workspace
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Nexlyn. All rights reserved.</div>
          <div className="uppercase tracking-[0.18em]">Process Architect™ · v1.0</div>
        </div>
      </footer>
    </div>
  );
}
