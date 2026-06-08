// Minimal, dependency-free markdown renderer tailored for SOP output.
// Supports: #/##/### headings, **bold**, *italic*, `code`, lists (- / 1.),
// task checkboxes ([ ] / [x]), simple GFM-style tables, horizontal rules.

const escapeHtml = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const inline = (s) => {
  let out = escapeHtml(s);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return out;
};

const parseTable = (lines, i) => {
  // lines[i] is header row, lines[i+1] is the separator row
  const header = lines[i].trim().slice(1, -1).split("|").map((c) => c.trim());
  const rows = [];
  let j = i + 2;
  while (j < lines.length && /^\s*\|.*\|\s*$/.test(lines[j])) {
    const cells = lines[j].trim().slice(1, -1).split("|").map((c) => c.trim());
    rows.push(cells);
    j++;
  }
  let html = "<table><thead><tr>";
  header.forEach((h) => (html += `<th>${inline(h)}</th>`));
  html += "</tr></thead><tbody>";
  rows.forEach((r) => {
    html += "<tr>";
    r.forEach((c) => (html += `<td>${inline(c)}</td>`));
    html += "</tr>";
  });
  html += "</tbody></table>";
  return { html, next: j };
};

export function renderMarkdown(md) {
  if (!md) return "";
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let html = "";
  let listType = null; // 'ul' | 'ol' | null
  const closeList = () => {
    if (listType) {
      html += `</${listType}>`;
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Table detection
    if (
      /^\s*\|.*\|\s*$/.test(line) &&
      i + 1 < lines.length &&
      /^\s*\|[\s\-:|]+\|\s*$/.test(lines[i + 1])
    ) {
      closeList();
      const { html: t, next } = parseTable(lines, i);
      html += t;
      i = next - 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*---\s*$/.test(line)) {
      closeList();
      html += "<hr/>";
      continue;
    }

    // Headings
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      closeList();
      const level = h[1].length;
      html += `<h${level}>${inline(h[2])}</h${level}>`;
      continue;
    }

    // Task checkbox
    const task = line.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/);
    if (task) {
      if (listType !== "ul") {
        closeList();
        html += '<ul class="task-list">';
        listType = "ul";
      }
      const checked = task[1].toLowerCase() === "x";
      html += `<li><label class="inline-flex items-start gap-2"><input type="checkbox" ${checked ? "checked" : ""} class="mt-1 accent-[#22D3C5]" />${inline(task[2])}</label></li>`;
      continue;
    }

    // Unordered list
    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    if (ul) {
      if (listType !== "ul") {
        closeList();
        html += "<ul>";
        listType = "ul";
      }
      html += `<li>${inline(ul[1])}</li>`;
      continue;
    }

    // Ordered list
    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ol) {
      if (listType !== "ol") {
        closeList();
        html += "<ol>";
        listType = "ol";
      }
      html += `<li>${inline(ol[1])}</li>`;
      continue;
    }

    // Blank line
    if (/^\s*$/.test(line)) {
      closeList();
      continue;
    }

    // Paragraph
    closeList();
    html += `<p>${inline(line)}</p>`;
  }
  closeList();
  return html;
}

export function reportToPlainText(report) {
  const sections = [
    ["Executive Summary", report.executive_summary],
    ["SOP Document", report.sop],
    ["Checklist", report.checklist],
    ["Roles & Responsibilities", report.roles],
    ["Risk Analysis", report.risks],
    ["Process Improvement Recommendations", report.recommendations],
  ];
  const header = [
    `NEXLYN PROCESS ARCHITECT`,
    `Process: ${report.process_name}`,
    `Department: ${report.department}`,
    `Owner: ${report.process_owner}`,
    `Generated: ${new Date(report.created_at || Date.now()).toLocaleString()}`,
    ``,
    `============================================================`,
    ``,
  ].join("\n");
  return (
    header +
    sections
      .map(([t, body]) => `## ${t}\n\n${body}\n\n------------------------------------------------------------\n`)
      .join("\n")
  );
}
