import React, { useRef, useState } from "react";
import { Copy, Check, Download, Share2, FileText, ListChecks, Users, ShieldAlert, Lightbulb, BookOpen, GitBranch } from "lucide-react";
import { renderMarkdown, reportToPlainText } from "@/lib/markdown";
import { toast } from "sonner";
import jsPDF from "jspdf";
import Flowchart, { flowchartToSteps } from "@/components/workspace/Flowchart";

const SECTION_DEFS = [
  { key: "executive_summary", title: "Executive Summary", icon: BookOpen, ordinal: "01" },
  { key: "flowchart", title: "Process Flow Diagram", icon: GitBranch, ordinal: "02", isFlowchart: true },
  { key: "sop", title: "SOP Document", icon: FileText, ordinal: "03" },
  { key: "checklist", title: "Checklist", icon: ListChecks, ordinal: "04" },
  { key: "roles", title: "Roles & Responsibilities", icon: Users, ordinal: "05" },
  { key: "risks", title: "Risk Analysis", icon: ShieldAlert, ordinal: "06" },
  { key: "recommendations", title: "Process Improvement Recommendations", icon: Lightbulb, ordinal: "07" },
];

async function copyToClipboard(text) {
  let ok = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand("copy");
      document.body.removeChild(ta);
    } catch {
      ok = false;
    }
  }
  return ok;
}

function CopyButton({ text, label, testId }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error("Copy failed");
    }
  };
  return (
    <button
      onClick={onCopy}
      data-testid={testId}
      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors px-2 py-1 rounded-md"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function ReportView({ report }) {
  const exportingRef = useRef(false);
  const [sharedRecently, setSharedRecently] = useState(false);

  const sectionMarkdown = (key) => report[key] || "";

  const handleShare = async () => {
    const url = `${window.location.origin}/r/${report.id}`;
    const ok = await copyToClipboard(url);
    if (ok) {
      setSharedRecently(true);
      toast.success("Public share link copied");
      setTimeout(() => setSharedRecently(false), 1800);
    } else {
      toast.error("Copy failed");
    }
  };

  const handleExportPdf = () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 48;
      const contentWidth = pageWidth - margin * 2;
      let y = margin;
      const genStamp = report.created_at ? new Date(report.created_at).toLocaleString() : "";

      const addPageIfNeeded = (extra = 0) => {
        if (y + extra > pageHeight - margin) {
          doc.addPage();
          y = margin;
        }
      };

      // Header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(14, 20, 32);
      doc.text("Nexlyn Process Architect", margin, y);
      y += 22;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(120, 120, 120);
      doc.text(
        `Process: ${report.process_name}   ·   Department: ${report.department}   ·   Owner: ${report.process_owner}`,
        margin,
        y,
        { maxWidth: contentWidth }
      );
      y += 14;
      doc.text(
        `Generated: ${genStamp}`,
        margin,
        y
      );
      y += 18;
      doc.setDrawColor(34, 211, 197);
      doc.setLineWidth(1);
      doc.line(margin, y, pageWidth - margin, y);
      y += 18;

      SECTION_DEFS.forEach((s, idx) => {
        const raw = sectionMarkdown(s.key);
        if (!raw) return;
        addPageIfNeeded(40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(14, 20, 32);
        doc.text(`${s.ordinal}.  ${s.title}`, margin, y);
        y += 16;

        let body;
        if (s.isFlowchart) {
          const steps = flowchartToSteps(raw);
          body = steps.length
            ? steps.map((step, i) => `${i + 1}. ${step}`).join("\n")
            : raw;
        } else {
          body = raw
            .replace(/^#{1,6}\s+/gm, "")
            .replace(/\*\*(.+?)\*\*/g, "$1")
            .replace(/\*(.+?)\*/g, "$1")
            .replace(/`([^`]+)`/g, "$1")
            .replace(/^- \[ \] /gm, "[ ] ")
            .replace(/^- \[x\] /gim, "[x] ")
            .replace(/^- /gm, "•  ");
        }

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(40, 40, 40);
        const lines = doc.splitTextToSize(body, contentWidth);
        const lineHeight = 14;
        lines.forEach((line) => {
          addPageIfNeeded(lineHeight);
          doc.text(line, margin, y);
          y += lineHeight;
        });

        y += 10;
        if (idx < SECTION_DEFS.length - 1) {
          addPageIfNeeded(10);
          doc.setDrawColor(220, 220, 220);
          doc.setLineWidth(0.5);
          doc.line(margin, y, pageWidth - margin, y);
          y += 18;
        }
      });

      // Footer on each page
      const totalPages = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
          "Generated by Nexlyn Process Architect™",
          margin,
          pageHeight - 24
        );
        doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 24, { align: "right" });
      }

      const safeName = (report.process_name || "process").replace(/[^a-z0-9-_]+/gi, "_");
      doc.save(`Nexlyn_${safeName}.pdf`);
      toast.success("PDF exported");
    } catch (e) {
      console.error(e);
      toast.error("PDF export failed");
    } finally {
      exportingRef.current = false;
    }
  };

  return (
    <div data-testid="report-view">
      {/* Report header */}
      <div className="border border-border rounded-md bg-card/40">
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 border-b border-border">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.2em] text-primary mb-2">
              Process Architecture Report
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl text-white tracking-tight break-words">
              {report.process_name}
            </h2>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
              <span>
                <span className="text-foreground/70">Department:</span>{" "}
                <span className="text-foreground">{report.department}</span>
              </span>
              <span>
                <span className="text-foreground/70">Owner:</span>{" "}
                <span className="text-foreground">{report.process_owner}</span>
              </span>
              <span>
                <span className="text-foreground/70">Generated:</span>{" "}
                <span className="text-foreground">
                  {report.created_at ? new Date(report.created_at).toLocaleString() : ""}
                </span>
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <CopyButton
              text={reportToPlainText(report)}
              label="Full report"
              testId="copy-entire-report-button"
            />
            <button
              onClick={handleShare}
              data-testid="share-report-button"
              className="inline-flex items-center gap-1.5 text-xs border border-border text-foreground hover:bg-muted hover:text-primary transition-colors px-3 py-1.5 rounded-md font-semibold"
              title="Copy public share link"
            >
              {sharedRecently ? <Check className="h-3.5 w-3.5 text-primary" /> : <Share2 className="h-3.5 w-3.5" />}
              {sharedRecently ? "Link copied" : "Share"}
            </button>
            <button
              onClick={handleExportPdf}
              data-testid="export-pdf-button"
              className="inline-flex items-center gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-[#4FE0D4] transition-colors px-3 py-1.5 rounded-md font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Sections */}
        <div className="px-2 sm:px-4">
          {SECTION_DEFS.map((s, idx) => {
            const value = report[s.key];
            if (!value) return null;
            return (
              <section
                key={s.key}
                data-testid={`section-${s.key}`}
                className={`px-4 sm:px-4 py-7 ${idx < SECTION_DEFS.length - 1 ? "border-b border-border" : ""}`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="text-[11px] font-mono text-muted-foreground mt-1.5 w-6 shrink-0">
                      {s.ordinal}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <s.icon className="h-4 w-4 text-primary shrink-0" />
                        <h3 className="font-serif text-xl text-white">{s.title}</h3>
                      </div>
                    </div>
                  </div>
                  <CopyButton
                    text={value}
                    label={s.title}
                    testId={`copy-section-${s.key}`}
                  />
                </div>
                {s.isFlowchart ? (
                  <div className="ml-9">
                    <Flowchart chart={value} />
                  </div>
                ) : (
                  <div
                    className="markdown-body ml-9"
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(value) }}
                  />
                )}
              </section>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          onClick={handleExportPdf}
          data-testid="export-pdf-button-bottom"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-[#4FE0D4] transition-colors rounded-md px-4 py-2 text-sm font-semibold"
        >
          <Download className="h-4 w-4" />
          Export PDF
        </button>
        <button
          onClick={handleShare}
          data-testid="share-report-button-bottom"
          className="inline-flex items-center gap-2 border border-border text-foreground hover:bg-muted hover:text-primary transition-colors rounded-md px-4 py-2 text-sm font-semibold"
        >
          <Share2 className="h-4 w-4" />
          {sharedRecently ? "Link copied" : "Share public link"}
        </button>
        <CopyButton
          text={reportToPlainText(report)}
          label="Full report"
          testId="copy-entire-report-button-bottom"
        />
      </div>
    </div>
  );
}
