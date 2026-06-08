from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import re
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import Dict, Optional, List
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
MODEL_PROVIDER = "anthropic"
MODEL_NAME = "claude-sonnet-4-5-20250929"

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(title="Nexlyn Process Architect API")
api_router = APIRouter(prefix="/api")


# ---------- Models ----------
class ProcessInput(BaseModel):
    process_name: str = Field(..., min_length=5, max_length=120)
    department: str = Field(..., min_length=1, max_length=80)
    process_owner: str = Field(..., min_length=1, max_length=120)
    process_description: str = Field(..., min_length=50, max_length=4000)
    current_steps: str = Field(..., min_length=20, max_length=8000)


class ProcessReport(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    process_name: str
    department: str
    process_owner: str
    executive_summary: str
    sop: str
    checklist: str
    roles: str
    risks: str
    recommendations: str
    flowchart: Optional[str] = None  # Mermaid flowchart syntax
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class JobStatus(BaseModel):
    job_id: str
    status: str  # queued | running | done | error
    progress: Dict[str, str]  # section_key -> queued|running|done|error
    error: Optional[str] = None
    report: Optional[ProcessReport] = None


# ---------- In-memory job store (single-instance backend) ----------
JOBS: Dict[str, JobStatus] = {}

SECTION_KEYS: List[str] = ["executive_summary", "sop", "checklist", "roles", "risks", "recommendations", "flowchart"]


# ---------- Prompts ----------
SYSTEM_PROMPT = """You are an elite operations consultant at a top-tier business systems firm with 20+ years experience architecting operational processes for high-growth companies and enterprise clients. You produce executive-grade, implementation-ready operational documentation that gets shipped into real business operations.

Voice: senior consultant. Confident, precise, direct. No emojis. No casual language. No filler. No hedging. No padding ("it is important to note…", "in today's fast-paced…"). No generic AI advice. Every sentence must add operational value.

Specificity rules:
- Name specific tools / systems / platforms when the input mentions or implies them (CRM, Slack, Drive, Zapier, etc.). If the input is silent, recommend a reasonable named tool (HubSpot, Salesforce, Notion, ClickUp, Asana, Linear, Slack, Zapier, Make).
- Quantify timeframes and SLAs in business hours / business days. Never vague ("soon", "as needed").
- Name owners by role (Head of CS, Account Executive, RevOps Lead, etc.), not generic ("the team").
- Recommendations must be implementable this quarter, not aspirational.

You will receive structured business process input. Return the seven artefacts using EXACTLY this delimiter format — no preamble, no commentary, no code fences:

<<<EXECUTIVE_SUMMARY>>>
...markdown...
<<<END>>>
<<<SOP>>>
...markdown...
<<<END>>>
<<<CHECKLIST>>>
...markdown...
<<<END>>>
<<<ROLES>>>
...markdown...
<<<END>>>
<<<RISKS>>>
...markdown...
<<<END>>>
<<<RECOMMENDATIONS>>>
...markdown...
<<<END>>>
<<<FLOWCHART>>>
...raw mermaid syntax only...
<<<END>>>

The first six sections are Markdown (## subheadings, **bold**, bullet lists, numbered lists, GFM tables). The seventh, FLOWCHART, is raw Mermaid flowchart syntax — no markdown, no code fences. Sections must appear in this exact order. Each section MUST be wrapped in its named open tag and the literal `<<<END>>>` close tag on its own line.

Content rules per section:

1. executive_summary — 2-3 tight paragraphs (under 180 words total). Cover: purpose, scope (in/out), owner & key stakeholders, strategic value, and a one-line headline of why this documentation matters now. Lead with the business outcome, not the process.

2. sop — Full SOP with these ## subsections in order: Purpose, Scope, Owner, Step-by-Step Procedure (numbered with sub-steps; include tools, triggers, timing/SLAs), Expected Outcome, Key Performance Indicators (KPIs). Detailed enough that a new hire could execute the procedure unaided. ~500-700 words. KPIs must be measurable with named units (e.g., "Time-to-first-response < 4 business hours", not "fast response").

3. checklist — Actionable checklist of the SOP using markdown task syntax "- [ ] ...". Group by phase using ## subheadings (## Pre-Execution, ## Execution, ## Post-Execution / Handoff). Each item is one observable action a single operator can verify. 12-25 items total.

4. roles — RACI matrix as a markdown table: Stage | Responsible | Accountable | Consulted | Informed. Cover every meaningful stage of the process (6-10 rows). Follow with a short ## Accountabilities subsection: each named role + 3-5 specific accountabilities tied to this process.

5. risks — Markdown table: Risk | Category | Likelihood (Low/Med/High) | Impact (Low/Med/High) | Mitigation. Categories: Missing/Assumed Steps, Operational Bottlenecks, Compliance/Quality, Handoff/Communication. Include 6-8 risks grounded in the actual process described — never generic ("data loss"). Each mitigation must be one concrete action. Follow with a short ## Critical Watchpoints paragraph naming the top 2 risks the owner must monitor weekly and the metric that surfaces each.

6. recommendations — 6-8 concrete recommendations. Each: **Recommendation: <imperative action title>** followed by 2-3 sentences containing (a) the named tool / automation / mechanism, (b) the role that owns the change, (c) the metric that proves it worked. Group under ## subheadings: ## Clarity & Standardisation, ## Operational Efficiency & Automation, ## Risk Reduction & Accountability, ## Scalability & Measurement. Every recommendation must reference something specific from the inputs — never reuse stock advice.

7. flowchart — Pure Mermaid `flowchart TD` (top-down) syntax representing the end-to-end happy-path of this process. STRICT RULES:
   - First line MUST be exactly: `flowchart TD`
   - 6 to 12 nodes total. Each node is a single concise action or state in Title Case (3-7 words).
   - Use shapes intentionally: `[Rectangle]` for actions, `([Rounded])` for start/end, `{Diamond}` for decisions, `[/Parallelogram/]` for inputs/outputs.
   - Use `-->` for linear flow and `-- Yes --> ` / `-- No --> ` on decision branches.
   - Node IDs: A, B, C, … (single letters or short alphanumeric like A1).
   - Do NOT include any text outside the Mermaid block. Do NOT include backticks or "```mermaid" fences. Do NOT include comments.
   - Example output (illustrative only — generate one specific to the input process):
     flowchart TD
       A([Lead Submitted]) --> B[CRM Record Created]
       B --> C[Assign Owner]
       C --> D[Send Welcome Email]
       D --> E[Schedule Follow-Up]
       E --> F{Qualified?}
       F -- Yes --> G([Opportunity Created])
       F -- No --> H([Nurture Sequence])

Return only the delimited sections — nothing before <<<EXECUTIVE_SUMMARY>>> and nothing after the final <<<END>>>."""


def _context_block(p: ProcessInput) -> str:
    return f"""Process Name: {p.process_name}
Department: {p.department}
Process Owner: {p.process_owner}

Process Description:
{p.process_description}

Current (Unstructured) Steps:
{p.current_steps}"""


SECTION_TAGS = {
    "executive_summary": "EXECUTIVE_SUMMARY",
    "sop": "SOP",
    "checklist": "CHECKLIST",
    "roles": "ROLES",
    "risks": "RISKS",
    "recommendations": "RECOMMENDATIONS",
    "flowchart": "FLOWCHART",
}


def _parse_delimited(text: str) -> dict:
    """Parse <<<TAG>>>...<<<END>>> delimited sections into a dict keyed by lowercase section name."""
    if not text:
        raise ValueError("Empty model output")
    out: dict = {}
    for key, tag in SECTION_TAGS.items():
        pattern = re.compile(
            r"<<<\s*" + re.escape(tag) + r"\s*>>>\s*(.*?)\s*<<<\s*END\s*>>>",
            re.DOTALL | re.IGNORECASE,
        )
        m = pattern.search(text)
        if m:
            out[key] = m.group(1).strip()
    return out


def _normalize_flowchart(text: str) -> str:
    """Strip code fences and ensure mermaid starts with 'flowchart TD'."""
    if not text:
        return ""
    t = text.strip()
    fence = re.match(r"^```(?:mermaid)?\s*(.*?)\s*```$", t, re.DOTALL | re.IGNORECASE)
    if fence:
        t = fence.group(1).strip()
    first_line = t.splitlines()[0].strip().lower() if t else ""
    if not first_line.startswith("flowchart") and not first_line.startswith("graph"):
        t = "flowchart TD\n" + t
    return t


async def _generate_full_report(p: ProcessInput) -> dict:
    session_id = f"nexlyn-{uuid.uuid4()}"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=SYSTEM_PROMPT,
    ).with_model(MODEL_PROVIDER, MODEL_NAME)

    user_text = f"""Generate the full operational documentation for the following business process.

{_context_block(p)}

Return the seven delimited sections in the exact format specified."""

    response = await chat.send_message(UserMessage(text=user_text))
    text = response if isinstance(response, str) else str(response)
    return _parse_delimited(text)


async def _run_job(job_id: str, payload: ProcessInput):
    job = JOBS[job_id]
    job.status = "running"
    # All sections marked running since they're produced in one call
    for k in SECTION_KEYS:
        job.progress[k] = "running"

    try:
        parsed = await _generate_full_report(payload)
        missing = [k for k in SECTION_KEYS if k not in parsed or not isinstance(parsed[k], str) or not parsed[k].strip()]
        if missing:
            raise RuntimeError(f"AI output missing or empty sections: {missing}")

        for k in SECTION_KEYS:
            job.progress[k] = "done"

        report = ProcessReport(
            process_name=payload.process_name,
            department=payload.department,
            process_owner=payload.process_owner,
            executive_summary=parsed["executive_summary"],
            sop=parsed["sop"],
            checklist=parsed["checklist"],
            roles=parsed["roles"],
            risks=parsed["risks"],
            recommendations=parsed["recommendations"],
            flowchart=_normalize_flowchart(parsed.get("flowchart", "")),
        )
        job.report = report
        job.status = "done"
        try:
            doc = report.model_dump()
            doc["created_at"] = doc["created_at"].isoformat()
            await db.process_reports.insert_one(doc)
        except Exception:
            logger.exception("Failed to persist report (non-fatal)")
    except Exception as e:
        logger.exception("Job failed")
        for k in SECTION_KEYS:
            if job.progress[k] != "done":
                job.progress[k] = "error"
        job.status = "error"
        job.error = str(e)


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"service": "Nexlyn Process Architect", "status": "online"}


@api_router.post("/generate")
async def start_generate(payload: ProcessInput, background_tasks: BackgroundTasks):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")
    job_id = str(uuid.uuid4())
    JOBS[job_id] = JobStatus(
        job_id=job_id,
        status="queued",
        progress={k: "queued" for k in SECTION_KEYS},
    )
    background_tasks.add_task(_run_job, job_id, payload)
    return {"job_id": job_id}


@api_router.get("/generate/{job_id}", response_model=JobStatus)
async def get_job(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@api_router.get("/reports/{report_id}", response_model=ProcessReport)
async def get_public_report(report_id: str):
    """Public, read-only view of a previously generated report."""
    doc = await db.process_reports.find_one({"id": report_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Report not found")
    # Convert ISO timestamp back to datetime for response model
    ca = doc.get("created_at")
    if isinstance(ca, str):
        try:
            doc["created_at"] = datetime.fromisoformat(ca)
        except Exception:
            doc["created_at"] = datetime.now(timezone.utc)
    return ProcessReport(**doc)


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
