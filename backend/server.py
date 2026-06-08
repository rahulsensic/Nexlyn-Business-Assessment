from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import json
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
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class JobStatus(BaseModel):
    job_id: str
    status: str  # queued | running | done | error
    progress: Dict[str, str]  # section_key -> queued|running|done|error
    error: Optional[str] = None
    report: Optional[ProcessReport] = None


# ---------- In-memory job store (single-instance backend) ----------
JOBS: Dict[str, JobStatus] = {}

SECTION_KEYS: List[str] = ["executive_summary", "sop", "checklist", "roles", "risks", "recommendations"]


# ---------- Prompts ----------
SYSTEM_PROMPT = """You are an elite operations consultant at a top-tier business systems firm with 20+ years experience architecting operational processes for high-growth companies and enterprise clients. You produce executive-grade, implementation-ready operational documentation that gets shipped into real business operations.

Voice: senior consultant. Confident, precise, direct. No emojis. No casual language. No filler. No hedging. No padding ("it is important to note…", "in today's fast-paced…"). No generic AI advice. Every sentence must add operational value.

Specificity rules:
- Name specific tools / systems / platforms when the input mentions or implies them (CRM, Slack, Drive, Zapier, etc.). If the input is silent, recommend a reasonable named tool (HubSpot, Salesforce, Notion, ClickUp, Asana, Linear, Slack, Zapier, Make).
- Quantify timeframes and SLAs in business hours / business days. Never vague ("soon", "as needed").
- Name owners by role (Head of CS, Account Executive, RevOps Lead, etc.), not generic ("the team").
- Recommendations must be implementable this quarter, not aspirational.

You will receive structured business process input. Return a STRICT JSON object with EXACTLY these six keys (and nothing else):

{
  "executive_summary": "...",
  "sop": "...",
  "checklist": "...",
  "roles": "...",
  "risks": "...",
  "recommendations": "..."
}

Each value is a Markdown string (## subheadings, **bold**, bullet lists, numbered lists, GFM tables). Do NOT wrap the JSON in code fences. Do NOT include commentary outside the JSON.

Content rules per section:

1. executive_summary — 2-3 tight paragraphs (under 180 words total). Cover: purpose, scope (in/out), owner & key stakeholders, strategic value, and a one-line headline of why this documentation matters now. Lead with the business outcome, not the process.

2. sop — Full SOP with these ## subsections in order: Purpose, Scope, Owner, Step-by-Step Procedure (numbered with sub-steps; include tools, triggers, timing/SLAs), Expected Outcome, Key Performance Indicators (KPIs). Detailed enough that a new hire could execute the procedure unaided. ~500-700 words. KPIs must be measurable with named units (e.g., "Time-to-first-response < 4 business hours", not "fast response").

3. checklist — Actionable checklist of the SOP using markdown task syntax "- [ ] ...". Group by phase using ## subheadings (## Pre-Execution, ## Execution, ## Post-Execution / Handoff). Each item is one observable action a single operator can verify. 12-25 items total.

4. roles — RACI matrix as a markdown table: Stage | Responsible | Accountable | Consulted | Informed. Cover every meaningful stage of the process (6-10 rows). Follow with a short ## Accountabilities subsection: each named role + 3-5 specific accountabilities tied to this process.

5. risks — Markdown table: Risk | Category | Likelihood (Low/Med/High) | Impact (Low/Med/High) | Mitigation. Categories: Missing/Assumed Steps, Operational Bottlenecks, Compliance/Quality, Handoff/Communication. Include 6-8 risks grounded in the actual process described — never generic ("data loss"). Each mitigation must be one concrete action. Follow with a short ## Critical Watchpoints paragraph naming the top 2 risks the owner must monitor weekly and the metric that surfaces each.

6. recommendations — 6-8 concrete recommendations. Each: **Recommendation: <imperative action title>** followed by 2-3 sentences containing (a) the named tool / automation / mechanism, (b) the role that owns the change, (c) the metric that proves it worked. Group under ## subheadings: ## Clarity & Standardisation, ## Operational Efficiency & Automation, ## Risk Reduction & Accountability, ## Scalability & Measurement. Every recommendation must reference something specific from the inputs — never reuse stock advice.

Return only the JSON object."""


def _context_block(p: ProcessInput) -> str:
    return f"""Process Name: {p.process_name}
Department: {p.department}
Process Owner: {p.process_owner}

Process Description:
{p.process_description}

Current (Unstructured) Steps:
{p.current_steps}"""


def _extract_json(text: str) -> dict:
    text = text.strip()
    fence = re.match(r"^```(?:json)?\s*(.*?)\s*```$", text, re.DOTALL | re.IGNORECASE)
    if fence:
        text = fence.group(1).strip()
    try:
        return json.loads(text)
    except Exception:
        pass
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return json.loads(text[start:end + 1])
    raise ValueError("Could not parse JSON from model output")


async def _generate_full_report(p: ProcessInput) -> dict:
    session_id = f"nexlyn-{uuid.uuid4()}"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=SYSTEM_PROMPT,
    ).with_model(MODEL_PROVIDER, MODEL_NAME)

    user_text = f"""Generate the full operational documentation for the following business process.

{_context_block(p)}

Return the strict JSON object as specified."""

    response = await chat.send_message(UserMessage(text=user_text))
    text = response if isinstance(response, str) else str(response)
    return _extract_json(text)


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
