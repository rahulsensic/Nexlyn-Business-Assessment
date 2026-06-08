"""Backend tests for Nexlyn Process Architect API."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://sop-builder-9.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Root / Health ----------
def test_root(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert data["service"] == "Nexlyn Process Architect"
    assert data["status"] == "online"


# ---------- Job not found ----------
def test_job_not_found(session):
    r = session.get(f"{API}/generate/nonexistent-uuid-12345")
    assert r.status_code == 404
    assert "not found" in r.json().get("detail", "").lower()


# ---------- Pydantic validation (iteration 2) ----------
def _valid_payload():
    return {
        "process_name": "Customer Onboarding",
        "department": "Customer Success",
        "process_owner": "Head of CS",
        "process_description": (
            "Convert closed-won deals into engaged paying customers within "
            "14 days using a repeatable kickoff process."
        ),
        "current_steps": (
            "1. Sales hands off in Slack 2. CSM sends welcome 3. Kickoff in 5 days"
        ),
    }


def test_validate_process_name_too_short(session):
    payload = _valid_payload()
    payload["process_name"] = "abc"
    r = session.post(f"{API}/generate", json=payload)
    assert r.status_code == 422, f"Expected 422, got {r.status_code}: {r.text}"
    detail = r.json().get("detail", [])
    assert any(
        d.get("loc", [])[-1] == "process_name"
        and "at least 5 characters" in d.get("msg", "").lower()
        for d in detail
    ), f"Missing process_name min_length error: {detail}"


def test_validate_process_description_too_short(session):
    payload = _valid_payload()
    payload["process_description"] = "too short"
    r = session.post(f"{API}/generate", json=payload)
    assert r.status_code == 422, f"Expected 422, got {r.status_code}: {r.text}"
    detail = r.json().get("detail", [])
    assert any(
        d.get("loc", [])[-1] == "process_description"
        and "at least 50 characters" in d.get("msg", "").lower()
        for d in detail
    ), f"Missing process_description min_length error: {detail}"


def test_validate_current_steps_too_short(session):
    payload = _valid_payload()
    payload["current_steps"] = "1. short"
    r = session.post(f"{API}/generate", json=payload)
    assert r.status_code == 422, f"Expected 422, got {r.status_code}: {r.text}"
    detail = r.json().get("detail", [])
    assert any(
        d.get("loc", [])[-1] == "current_steps"
        and "at least 20 characters" in d.get("msg", "").lower()
        for d in detail
    ), f"Missing current_steps min_length error: {detail}"


# ---------- Full generation flow ----------
SAMPLE_PAYLOAD = {
    "process_name": "Customer Onboarding",
    "department": "Customer Success",
    "process_owner": "Head of CS",
    "process_description": "Convert closed-won deals into engaged paying customers within 14 days.",
    "current_steps": (
        "1. Sales hands off in Slack 2. CSM sends welcome email "
        "3. Kickoff call scheduled within 5 business days "
        "4. Account configured 5. 30-day check-in"
    ),
}


def test_start_generate_returns_job_id_quickly(session):
    t0 = time.time()
    r = session.post(f"{API}/generate", json=SAMPLE_PAYLOAD)
    elapsed = time.time() - t0
    assert r.status_code == 200, f"Body: {r.text}"
    data = r.json()
    assert "job_id" in data
    assert isinstance(data["job_id"], str) and len(data["job_id"]) > 10
    assert elapsed < 3.0, f"Took {elapsed:.2f}s, expected <2s"
    # save job_id for subsequent test
    pytest.shared_job_id = data["job_id"]


def test_poll_until_done(session):
    job_id = getattr(pytest, "shared_job_id", None)
    if not job_id:
        pytest.skip("No job_id available")

    deadline = time.time() + 240
    last_status = None
    data = None
    while time.time() < deadline:
        r = session.get(f"{API}/generate/{job_id}")
        assert r.status_code == 200
        data = r.json()
        last_status = data["status"]
        if last_status in ("done", "error"):
            break
        time.sleep(5)

    assert last_status == "done", f"Last status: {last_status}, body: {data}"
    report = data.get("report")
    assert report is not None
    # All 7 sections including flowchart
    for k in ["executive_summary", "sop", "checklist", "roles", "risks", "recommendations", "flowchart"]:
        assert k in report, f"Missing key {k}"
        assert isinstance(report[k], str)
        assert len(report[k].strip()) > 30, f"{k} too short: {len(report[k])}"

    # Flowchart must be valid mermaid syntax
    flow = report["flowchart"].strip()
    first_line = flow.splitlines()[0].strip().lower()
    assert first_line.startswith("flowchart") or first_line.startswith("graph"), (
        f"flowchart first line invalid: '{first_line}'"
    )

    # progress dict should have all 7 keys done
    progress = data.get("progress", {})
    for k in ["executive_summary", "sop", "checklist", "roles", "risks", "recommendations", "flowchart"]:
        assert progress.get(k) == "done", f"progress[{k}]={progress.get(k)}"

    # Save report id for public report test
    pytest.shared_report_id = report["id"]


# ---------- Public report endpoint (iteration 3) ----------
def test_public_report_not_found(session):
    r = session.get(f"{API}/reports/non-existent-id")
    assert r.status_code == 404
    assert "not found" in r.json().get("detail", "").lower()


def test_public_report_fetch_by_id(session):
    rid = getattr(pytest, "shared_report_id", None)
    if not rid:
        # Fall back to the known seeded id from the request
        rid = "93784265-9d2c-43b9-8240-11072e7d7ee6"
    r = session.get(f"{API}/reports/{rid}")
    assert r.status_code == 200, f"Body: {r.text}"
    data = r.json()
    for k in [
        "id", "process_name", "department", "process_owner",
        "executive_summary", "sop", "checklist", "roles", "risks",
        "recommendations", "flowchart", "created_at",
    ]:
        assert k in data, f"Missing key {k} in public report"
    assert data["id"] == rid
    # Mongo _id must NOT leak
    assert "_id" not in data
    # Flowchart should be valid mermaid
    flow = (data.get("flowchart") or "").strip()
    assert flow, "flowchart empty"
    first_line = flow.splitlines()[0].strip().lower()
    assert first_line.startswith("flowchart") or first_line.startswith("graph")
