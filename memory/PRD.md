# Nexlyn Process Architect™ — PRD

## Original Problem Statement
Build "Nexlyn AI SOP Builder™" (later renamed by user to **Nexlyn Process Architect™**) — a mobile-first premium SaaS that converts unstructured business process descriptions into 6 executive-ready documents:
1. Executive Summary
2. SOP Document
3. Checklist
4. Roles & Responsibilities
5. Risk Analysis
6. Process Improvement Recommendations

Targeted at consultants, operations leaders, agency owners, business managers. Must feel like premium business systems software (Notion / Linear / Attio level), not a startup template or AI toy.

## User Choices (verbatim)
- AI Model: **Claude Sonnet 4.5** (`claude-sonnet-4-5-20250929`) via Emergent Universal LLM Key
- Authentication: **None** (open MVP)
- PDF Export: **Client-side** (jsPDF)
- Demo templates: **REMOVED** — blank workspace + placeholder examples + helper text only
- Brand rename: "Nexlyn AI SOP Builder" → **"Nexlyn Process Architect™"**
- Visual: Dark mode default, `#111315` background, `#D4A017` gold accent
- Typography: Playfair Display (headings), Manrope (body)
- Aesthetic: Notion / Linear / Attio level, executive consulting feel

## Architecture
- **Backend**: FastAPI (single-instance) at `0.0.0.0:8001`, all routes under `/api`.
  - `POST /api/generate` — enqueues async background job, returns `{job_id}` immediately
  - `GET /api/generate/{job_id}` — returns `JobStatus { status, progress, report?, error? }`
  - In-memory `JOBS` dict (acceptable for MVP). Reports persisted to MongoDB `process_reports` collection on completion.
  - Single Claude Sonnet 4.5 call returning strict JSON with the 6 sections. Polling pattern chosen because a single LLM call exceeds the 60s ingress timeout.
- **Frontend**: React 19 + react-router-dom v7 + Tailwind + shadcn/ui + sonner + lucide-react + jsPDF.
  - Pages: `/` (Landing), `/workspace` (Workspace).
  - Polling every 2s on `/api/generate/{job_id}` until status `done`/`error`.

## What's Been Implemented (Feb 2026)
- [x] Backend `POST /api/generate` + `GET /api/generate/{job_id}` (background job + polling pattern)
- [x] Claude Sonnet 4.5 integration via `emergentintegrations.llm.chat`
- [x] Strict JSON system prompt producing 6 markdown sections
- [x] MongoDB persistence of completed reports (`process_reports` collection)
- [x] Landing page (hero, capabilities grid, how-it-works, CTA, footer)
- [x] Workspace with sidebar (Process Architect active + 6 SOON-badged future modules)
- [x] Input form with 5 fields + helper text + placeholder examples (NO demo templates)
- [x] GenerationProgress UI with 6 section indicators + progress bar
- [x] ReportView with 6 sections, markdown rendering (tables, lists, checkboxes), per-section + full-report Copy
- [x] Client-side PDF export via jsPDF (typed text, branded header)
- [x] Mobile responsive: hamburger menu + drawer
- [x] Clipboard fallback for restricted contexts (sandboxed iframes)
- [x] Dark luxury theme (#111315 bg, #D4A017 accent, Playfair Display + Manrope)

## Tested (Iteration 1 — 100% pass both backend & frontend)
- Backend pytest suite at `/app/backend/tests/test_nexlyn_api.py`
- Frontend Playwright validated landing nav, workspace form validation, full generation flow (~138s), report rendering, copy buttons, PDF export, new-process reset, and mobile drawer

## Prioritized Backlog
### P1
- Surface a `404 / job expired` UX path if user lands on workspace mid-poll after a server restart
- Add `min_length` / strip validation on backend Pydantic input model (frontend already validates)

### P2 (future modules — architecture already supports)
- SOP Builder, Workflow Designer, CRM Architecture Generator, Automation Recommendations, ClickUp System Builder, Process Audit Engine

### P3 (commercial)
- Auth + per-user history of generated reports
- Team workspaces & collaboration
- Stripe billing tier (free preview / paid full report)
- Stored library of generated SOPs with search
- Flowchart generation (Mermaid) from SOP

## Next Action Items
- User review of UX & AI output quality
- Decide whether to add: auth + history, billing, or one of the future modules next

## Iteration 2 (Feb 2026) — Brand Polish + Validation
- [x] Switched to Nexlyn brand system: bg `#0E1420`, primary `#22D3C5`, secondary text `#8A93A6`, Inter typography throughout (Playfair Display + Manrope removed).
- [x] Re-mapped Tailwind `fontFamily.serif` to Inter in `tailwind.config.js` so all heading utilities produce Inter (fixed cascade issue where `@layer base` was shadowed by Tailwind utilities).
- [x] Backend Pydantic min_length: `process_name >=5`, `process_description >=50`, `current_steps >=20`, `department >=1`, `process_owner >=1`. Returns 422 with field-level errors.
- [x] Frontend InputForm validation matches backend exactly; live counter `(X/50 characters)` on process_description.
- [x] AI prompt sharpened with explicit specificity rules: named tools, business-day SLAs, named role owners, measurable KPIs. Verified output references HubSpot/Notion/Loom + role-specific owners + measurable metrics (no AI fluff).
- [x] Testing agent iteration 2: backend 7/7 pass; frontend 100% after typography fix.

## Iteration 3 (Phase 2.5 — Feb 2026) — Visualization + Sharing + UX Polish
- [x] **Mermaid flowchart** auto-generated as 7th artefact. Rendered visually in workspace + public report (teal-bordered nodes, decision diamonds, branch labels). Exported into PDF as numbered text steps via `flowchartToSteps()` helper.
- [x] **Public shareable links** at `/r/{report_id}` — read-only, full Nexlyn branding, watermark "Generated by Nexlyn Process Architect™", dual "Create Your Own Process" CTAs. Endpoint: `GET /api/reports/{id}`.
- [x] **Share button** in workspace report copies `<origin>/r/<id>` to clipboard with "Link copied" confirmation.
- [x] **Live character counters** next to every form field (X/5, X/1, X/50, X/20) — color-shift to teal when threshold met. Real-time guidance before validation errors.
- [x] **Delimiter-based AI parsing** (`<<<TAG>>>...<<<END>>>`) replacing JSON — far more reliable for markdown content with backticks/quotes/newlines. Strict 7-section format.
- [x] **PDF polish** — "Generated by Nexlyn Process Architect™" footer + page X of N on every page.
- [x] **Mobile responsive markdown tables** — block + overflow-x:auto for screens <640px so RACI / risk matrices no longer overflow viewport on phones.
- [x] **Tests**: backend pytest 9/9, frontend Playwright validated all enhancements end-to-end including share button, public 404 state, live counters color-shifts, full generation with flowchart, and zero console errors.

