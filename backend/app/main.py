from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .engine import advance_session, analyze_resume_and_jd, create_session, get_session
from .models import (
    AnalyzeRequest,
    AnswerRequest,
    AnswerResponse,
    SkillAnalysis,
    StartInterviewRequest,
    StartInterviewResponse,
)

app = FastAPI(title="AI Interview Copilot API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/analyze", response_model=SkillAnalysis)
def analyze(payload: AnalyzeRequest) -> SkillAnalysis:
    return analyze_resume_and_jd(payload.resume_text, payload.job_description)


@app.post("/api/interview/start", response_model=StartInterviewResponse)
def start_interview(payload: StartInterviewRequest) -> StartInterviewResponse:
    session = create_session(
        candidate_name=payload.candidate_name,
        role=payload.role,
        resume_text=payload.resume_text,
        job_description=payload.job_description,
    )
    return StartInterviewResponse(session=session)


@app.get("/api/interview/{session_id}", response_model=StartInterviewResponse)
def fetch_session(session_id: str) -> StartInterviewResponse:
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return StartInterviewResponse(session=session)


@app.post("/api/interview/respond", response_model=AnswerResponse)
def respond(payload: AnswerRequest) -> AnswerResponse:
    session = get_session(payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    try:
        updated_session, latest_evaluation, final_report = advance_session(session, payload.answer)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return AnswerResponse(
        session=updated_session,
        latest_evaluation=latest_evaluation,
        final_report=final_report,
    )
