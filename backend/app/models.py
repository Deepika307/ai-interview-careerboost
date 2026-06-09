from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    resume_text: str = Field(..., min_length=20)
    job_description: str = Field(..., min_length=20)


class SkillAnalysis(BaseModel):
    matched_skills: list[str]
    missing_skills: list[str]
    resume_skills: list[str]
    jd_skills: list[str]
    match_score: int
    summary: str


class StartInterviewRequest(AnalyzeRequest):
    candidate_name: str = Field(..., min_length=2)
    role: str = Field(..., min_length=2)


class EvaluationResult(BaseModel):
    score: int
    confidence: Literal["low", "medium", "high"]
    signals: list[str]
    improvement_tip: str


class InterviewQuestion(BaseModel):
    id: str
    category: Literal["hr", "technical"]
    difficulty: Literal["easy", "medium", "hard"]
    prompt: str
    target_skills: list[str]


class InterviewTurn(BaseModel):
    question: InterviewQuestion
    answer: str
    evaluation: EvaluationResult


class InterviewSession(BaseModel):
    session_id: str
    candidate_name: str
    role: str
    analysis: SkillAnalysis
    difficulty_level: int
    turns: list[InterviewTurn]
    next_question: InterviewQuestion | None
    status: Literal["active", "complete"]


class StartInterviewResponse(BaseModel):
    session: InterviewSession


class AnswerRequest(BaseModel):
    session_id: str
    answer: str = Field(..., min_length=3)


class AnswerResponse(BaseModel):
    session: InterviewSession
    latest_evaluation: EvaluationResult
    final_report: dict | None = None
