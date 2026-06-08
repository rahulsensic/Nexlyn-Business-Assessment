import React, { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";

let _initialized = false;
function ensureInit() {
  if (_initialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    securityLevel: "loose",
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    flowchart: { htmlLabels: true, curve: "basis", padding: 18, useMaxWidth: true },
    themeVariables: {
      background: "transparent",
      primaryColor: "#131A29",
      primaryTextColor: "#FFFFFF",
      primaryBorderColor: "#22D3C5",
      secondaryColor: "#1A2336",
      tertiaryColor: "#0E1420",
      lineColor: "#22D3C5",
      textColor: "#FFFFFF",
      mainBkg: "#131A29",
      nodeBorder: "#22D3C5",
      clusterBkg: "#131A29",
      clusterBorder: "#232E47",
      edgeLabelBackground: "#0E1420",
      fontSize: "14px",
    },
  });
  _initialized = true;
}

// Initialize once at module load (safe; mermaid.initialize is idempotent and we guard with the flag).
ensureInit();

let _uid = 0;
const nextId = () => `mmd-${Date.now()}-${++_uid}`;

export default function Flowchart({ chart, className = "", onReady }) {
  const ref = useRef(null);
  const [svg, setSvg] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!chart || !chart.trim()) {
      return;
    }
    let cancelled = false;
    const id = nextId();
    (async () => {
      try {
        const { svg: rendered } = await mermaid.render(id, chart);
        if (cancelled) return;
        setSvg(rendered);
        setError(null);
        if (onReady) onReady(rendered);
      } catch (e) {
        if (cancelled) return;
        setError(e?.message || "Could not render flowchart");
        setSvg("");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chart, onReady]);

  if (error) {
    return (
      <div
        className={`border border-border rounded-md p-4 text-sm text-muted-foreground bg-card/40 ${className}`}
        data-testid="flowchart-fallback"
      >
        <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground mb-2">
          Flowchart (raw Mermaid)
        </div>
        <pre className="whitespace-pre-wrap text-xs font-mono text-foreground/80 overflow-x-auto">
          {chart}
        </pre>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-testid="flowchart-svg"
      className={`mermaid-canvas overflow-x-auto rounded-md border border-border bg-background/50 p-4 sm:p-6 flex justify-center ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/**
 * Extract a clean step list (Title-cased nodes) from Mermaid flowchart source.
 * Used to embed the flowchart in the PDF as a readable bullet path.
 */
export function flowchartToSteps(chart) {
  if (!chart) return [];
  const lines = chart.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const seen = new Set();
  const steps = [];
  // Match shapes: [text], ([text]), {text}, [/text/], [(text)]
  const shapeRe = /([A-Za-z0-9_]+)\s*(?:\[\(([^)]+)\)\]|\(\[([^\]]+)\]\)|\[\/([^/]+)\/\]|\[([^\]]+)\]|\{([^}]+)\}|\(([^)]+)\))/g;
  for (const line of lines) {
    let m;
    while ((m = shapeRe.exec(line)) !== null) {
      const id = m[1];
      const label = (m[2] || m[3] || m[4] || m[5] || m[6] || m[7] || "").trim();
      if (!label) continue;
      if (seen.has(id)) continue;
      seen.add(id);
      steps.push(label);
    }
  }
  return steps;
}
