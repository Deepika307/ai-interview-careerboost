# AI Interview Copilot

`AI Interview Copilot` is a 1-day MVP for a resume-ready LLM project. It simulates an adaptive mock interviewer that analyzes a candidate's resume against a job description, asks HR and technical questions, adjusts difficulty based on response quality, stores interview memory, and generates targeted feedback.

## Why this is strong for a resume

This project demonstrates:

- LLM-oriented system design
- multi-agent style workflow decomposition
- adaptive interview logic
- memory and interview history
- resume/JD semantic analysis layer
- upgrade path to real LLMs, embeddings, and vector search

## MVP Features

- Resume analysis with skill extraction
- Job description analysis with skill-gap detection
- Adaptive interview session with HR and technical questions
- Dynamic difficulty adjustment based on answer quality
- Persistent local interview memory and progress tracking
- Final feedback report with strengths, weak areas, and study plan

## Architecture

```text
Next.js UI
   |
   v
FastAPI API
   |
   +--> Resume/JD Analyzer
   +--> Interview Orchestrator
   +--> Feedback Engine
   +--> Local Memory Store
```

## Project Structure

```text
frontend/   Next.js + Tailwind UI
backend/    FastAPI interview engine
```

## Run Locally

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend expects the backend at `http://localhost:8000`.

## Resume Bullet

Developed an AI-powered interview copilot using a modular LLM-ready architecture with resume/job-description analysis, adaptive technical and HR interview generation, conversational memory, dynamic difficulty adjustment, and real-time feedback reporting across a Next.js and FastAPI stack.

## How to extend this into a true GenAI system

### LLM integration

- Replace heuristic analyzers with OpenAI, Gemini, or Claude
- Use LangGraph to orchestrate dedicated interviewer agents

### RAG

- Add ChromaDB or FAISS
- Store resume chunks, question bank, and interview history embeddings

### Voice

- Add Whisper for speech-to-text
- Add TTS for spoken interviewer responses

### Live coding

- Add code editor + execution sandbox
- Evaluate correctness, complexity, and communication

## Suggested demo flow

1. Paste resume text
2. Paste a target job description
3. Start interview
4. Answer adaptive questions
5. Show feedback and weak-skill study plan

## Notes

This MVP is intentionally built so you can show a complete product quickly in one day. The architecture, naming, API boundaries, and UX are designed to make the project look and evolve like a serious LLM system even before real model providers are added.
