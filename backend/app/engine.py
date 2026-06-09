from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Literal
from uuid import uuid4

from .models import EvaluationResult, InterviewQuestion, InterviewSession, InterviewTurn, SkillAnalysis

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
STORE_PATH = DATA_DIR / "sessions.json"

SKILL_KEYWORDS = {
    "python": ["python", "fastapi", "flask", "django", "pandas"],
    "javascript": ["javascript", "typescript", "node", "react", "next.js", "nextjs"],
    "sql": ["sql", "postgres", "mysql", "sqlite", "database"],
    "data structures": ["array", "linked list", "stack", "queue", "tree", "graph", "hashmap"],
    "algorithms": ["algorithm", "complexity", "dynamic programming", "greedy", "binary search"],
    "system design": ["scalability", "load balancer", "cache", "microservices", "distributed"],
    "machine learning": ["machine learning", "ml", "supervised", "classification", "regression"],
    "llm": ["llm", "langchain", "langgraph", "prompt", "rag", "embedding", "vector"],
    "cloud": ["aws", "gcp", "azure", "docker", "kubernetes", "ci/cd"],
    "communication": ["stakeholder", "team", "collaboration", "ownership", "leadership"],
}

QUESTION_BANK = [
    {
        "category": "hr",
        "difficulty": "easy",
        "prompt": "Tell me about yourself and why this role is a strong match for you.",
        "target_skills": ["communication"],
    },
    {
        "category": "technical",
        "difficulty": "easy",
        "prompt": "Walk me through one project from your resume and explain the problem, your approach, and the outcome.",
        "target_skills": ["communication", "javascript", "python"],
    },
    {
        "category": "technical",
        "difficulty": "medium",
        "prompt": "How would you design an adaptive interview system that changes difficulty based on a candidate's answers?",
        "target_skills": ["system design", "llm"],
    },
    {
        "category": "technical",
        "difficulty": "medium",
        "prompt": "If an interviewer agent gives inconsistent feedback, how would you improve reliability in the evaluation pipeline?",
        "target_skills": ["llm", "machine learning", "system design"],
    },
    {
        "category": "hr",
        "difficulty": "medium",
        "prompt": "Describe a time you received difficult feedback. What changed in your work afterward?",
        "target_skills": ["communication"],
    },
    {
        "category": "technical",
        "difficulty": "hard",
        "prompt": "Design a retrieval layer for interview history and resume context that supports personalized follow-up questions at low latency.",
        "target_skills": ["llm", "system design", "sql"],
    },
    {
        "category": "technical",
        "difficulty": "hard",
        "prompt": "How would you evaluate whether an AI interviewer is truly improving candidate outcomes over time?",
        "target_skills": ["machine learning", "algorithms", "communication"],
    },
]

FILLER_WORDS = {"um", "uh", "like", "basically", "actually", "literally"}


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def extract_skills(text: str) -> list[str]:
    normalized = _normalize(text)
    found: list[str] = []
    for skill, keywords in SKILL_KEYWORDS.items():
        if any(keyword in normalized for keyword in keywords):
            found.append(skill)
    return sorted(found)


def analyze_resume_and_jd(resume_text: str, job_description: str) -> SkillAnalysis:
    resume_skills = extract_skills(resume_text)
    jd_skills = extract_skills(job_description)
    matched = sorted(set(resume_skills).intersection(jd_skills))
    missing = sorted(set(jd_skills) - set(resume_skills))

    if jd_skills:
        match_score = int(round((len(matched) / len(jd_skills)) * 100))
    else:
        match_score = 50

    summary = (
        f"The candidate aligns with {len(matched)} of {len(jd_skills) or 1} targeted skill areas. "
        f"Strongest overlap: {', '.join(matched[:3]) or 'general engineering fundamentals'}. "
        f"Biggest growth areas: {', '.join(missing[:3]) or 'deeper interview communication and examples'}."
    )

    return SkillAnalysis(
        matched_skills=matched,
        missing_skills=missing,
        resume_skills=resume_skills,
        jd_skills=jd_skills,
        match_score=match_score,
        summary=summary,
    )


def _difficulty_for_level(level: int) -> Literal["easy", "medium", "hard"]:
    if level <= 1:
        return "easy"
    if level == 2:
        return "medium"
    return "hard"


def _pick_question(session: InterviewSession) -> InterviewQuestion | None:
    asked_prompts = {turn.question.prompt for turn in session.turns}
    desired_difficulty = _difficulty_for_level(session.difficulty_level)
    priority_skills = session.analysis.missing_skills or session.analysis.jd_skills or ["communication"]

    candidates = [
        item
        for item in QUESTION_BANK
        if item["prompt"] not in asked_prompts and item["difficulty"] == desired_difficulty
    ]

    if not candidates:
        candidates = [item for item in QUESTION_BANK if item["prompt"] not in asked_prompts]
    if not candidates:
        return None

    def rank(item: dict) -> tuple[int, int]:
        overlap = len(set(item["target_skills"]).intersection(priority_skills))
        category_bonus = 1 if item["category"] == "technical" and session.analysis.matched_skills else 0
        return (overlap, category_bonus)

    best = sorted(candidates, key=rank, reverse=True)[0]
    return InterviewQuestion(
        id=str(uuid4()),
        category=best["category"],
        difficulty=best["difficulty"],
        prompt=best["prompt"],
        target_skills=best["target_skills"],
    )


def evaluate_answer(answer: str, question: InterviewQuestion, analysis: SkillAnalysis) -> EvaluationResult:
    normalized = _normalize(answer)
    words = normalized.split()
    word_count = len(words)
    skill_hits = len(set(extract_skills(answer)).intersection(set(question.target_skills + analysis.jd_skills)))
    structure_hits = sum(1 for cue in ["problem", "approach", "result", "impact", "tradeoff"] if cue in normalized)
    filler_count = sum(1 for word in words if word in FILLER_WORDS)

    score = 35
    score += min(word_count, 140) // 7
    score += skill_hits * 8
    score += structure_hits * 6
    score -= filler_count * 2
    score = max(20, min(score, 96))

    if score >= 80:
        confidence: Literal["low", "medium", "high"] = "high"
    elif score >= 60:
        confidence = "medium"
    else:
        confidence = "low"

    signals: list[str] = []
    if word_count >= 60:
        signals.append("Provided a reasonably detailed answer")
    else:
        signals.append("Answer was brief and could use more context")

    if skill_hits:
        signals.append("Referenced role-relevant technical concepts")
    else:
        signals.append("Did not clearly connect the answer to target skills")

    if structure_hits >= 2:
        signals.append("Used a structured explanation")
    else:
        signals.append("Could improve with clearer problem-approach-impact structure")

    improvement_tip = (
        "Use a tighter story: describe the problem, your exact decision-making, tradeoffs, and measurable impact."
        if score < 75
        else "Push one level deeper on tradeoffs, metrics, and why your solution was better than alternatives."
    )

    return EvaluationResult(
        score=score,
        confidence=confidence,
        signals=signals,
        improvement_tip=improvement_tip,
    )


def _load_store() -> dict:
    if not STORE_PATH.exists():
        return {}
    return json.loads(STORE_PATH.read_text(encoding="utf-8"))


def _save_store(store: dict) -> None:
    STORE_PATH.write_text(json.dumps(store, indent=2), encoding="utf-8")


def _session_to_dict(session: InterviewSession) -> dict:
    return json.loads(session.model_dump_json())


def _dict_to_session(data: dict) -> InterviewSession:
    return InterviewSession.model_validate(data)


def create_session(candidate_name: str, role: str, resume_text: str, job_description: str) -> InterviewSession:
    analysis = analyze_resume_and_jd(resume_text, job_description)
    session = InterviewSession(
        session_id=str(uuid4()),
        candidate_name=candidate_name,
        role=role,
        analysis=analysis,
        difficulty_level=1 if analysis.match_score < 55 else 2,
        turns=[],
        next_question=None,
        status="active",
    )
    session.next_question = _pick_question(session)
    persist_session(session)
    return session


def get_session(session_id: str) -> InterviewSession | None:
    store = _load_store()
    raw = store.get(session_id)
    return _dict_to_session(raw) if raw else None


def persist_session(session: InterviewSession) -> None:
    store = _load_store()
    store[session.session_id] = _session_to_dict(session)
    _save_store(store)


def advance_session(session: InterviewSession, answer: str) -> tuple[InterviewSession, EvaluationResult, dict | None]:
    if session.status == "complete" or session.next_question is None:
        raise ValueError("Session is already complete.")

    evaluation = evaluate_answer(answer, session.next_question, session.analysis)
    session.turns.append(
        InterviewTurn(
            question=session.next_question,
            answer=answer,
            evaluation=evaluation,
        )
    )

    average_score = sum(turn.evaluation.score for turn in session.turns) / len(session.turns)
    if evaluation.score >= 78 and session.difficulty_level < 3:
        session.difficulty_level += 1
    elif evaluation.score < 55 and session.difficulty_level > 1:
        session.difficulty_level -= 1
    elif average_score > 70 and session.difficulty_level < 3:
        session.difficulty_level = min(session.difficulty_level + 1, 3)

    if len(session.turns) >= 5:
        session.next_question = None
        session.status = "complete"
        report = build_final_report(session)
    else:
        session.next_question = _pick_question(session)
        report = None

    persist_session(session)
    return session, evaluation, report


def build_final_report(session: InterviewSession) -> dict:
    scores = [turn.evaluation.score for turn in session.turns]
    avg_score = int(round(sum(scores) / max(len(scores), 1)))
    weak_signals = [
        turn.question.target_skills[0]
        for turn in session.turns
        if turn.evaluation.score < 70 and turn.question.target_skills
    ]
    weak_topics = sorted(set(weak_signals + session.analysis.missing_skills))[:4]
    strengths = sorted(set(session.analysis.matched_skills))[:4] or ["communication", "project articulation"]

    if avg_score >= 80:
        readiness = "Strong"
    elif avg_score >= 65:
        readiness = "Developing"
    else:
        readiness = "Needs Practice"

    plan = [
        f"Review {topic} with one project-based example and one interview-style explanation."
        for topic in weak_topics
    ] or ["Practice turning project work into concise STAR-format answers."]

    return {
        "average_score": avg_score,
        "readiness": readiness,
        "strengths": strengths,
        "weak_topics": weak_topics,
        "study_plan": plan,
        "summary": (
            f"{session.candidate_name} showed {readiness.lower()} interview readiness for {session.role}. "
            f"Best signals came from {', '.join(strengths[:2])}. "
            f"Primary improvement areas are {', '.join(weak_topics[:2]) or 'answer structure and specificity'}."
        ),
    }
