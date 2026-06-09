"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

type Analysis = {
  matched_skills: string[];
  missing_skills: string[];
  resume_skills: string[];
  jd_skills: string[];
  match_score: number;
  summary: string;
};

type Evaluation = {
  score: number;
  confidence: "low" | "medium" | "high";
  signals: string[];
  improvement_tip: string;
};

type Question = {
  id: string;
  category: "hr" | "technical";
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  target_skills: string[];
};

type InterviewTurn = {
  question: Question;
  answer: string;
  evaluation: Evaluation;
};

type Session = {
  session_id: string;
  candidate_name: string;
  role: string;
  analysis: Analysis;
  difficulty_level: number;
  turns: InterviewTurn[];
  next_question: Question | null;
  status: "active" | "complete";
};

type FinalReport = {
  average_score: number;
  readiness: string;
  strengths: string[];
  weak_topics: string[];
  study_plan: string[];
  summary: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

const sampleResume = `Built a full-stack project using React, Next.js, FastAPI, Python, SQL, and Docker. Worked on authentication, REST APIs, and responsive UI. Built a small RAG prototype using embeddings and prompt engineering. Collaborated in a team and shipped features in short sprints.`;
const sampleJD = `We are hiring a software engineer with experience in JavaScript, React, Next.js, Python, FastAPI, SQL, system design, machine learning, and LLM application development. Strong communication and ownership are required.`;

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || "Request failed");
  }

  return response.json();
}

export default function Home() {
  const [candidateName, setCandidateName] = useState("Deepika");
  const [role, setRole] = useState("AI/ML Intern");
  const [resumeText, setResumeText] = useState(sampleResume);
  const [jobDescription, setJobDescription] = useState(sampleJD);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [answer, setAnswer] = useState("");
  const [lastEvaluation, setLastEvaluation] = useState<Evaluation | null>(null);
  const [finalReport, setFinalReport] = useState<FinalReport | null>(null);
  const [loading, setLoading] = useState<"analyze" | "interview" | "answer" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const analyzeProfile = async () => {
    try {
      setLoading("analyze");
      setError(null);
      const data = await postJson<Analysis>("/api/analyze", {
        resume_text: resumeText,
        job_description: jobDescription,
      });
      setAnalysis(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not analyze profile");
    } finally {
      setLoading(null);
    }
  };

  const startInterview = async () => {
    try {
      setLoading("interview");
      setError(null);
      const data = await postJson<{ session: Session }>("/api/interview/start", {
        candidate_name: candidateName,
        role,
        resume_text: resumeText,
        job_description: jobDescription,
      });
      setSession(data.session);
      setAnalysis(data.session.analysis);
      setLastEvaluation(null);
      setFinalReport(null);
      setAnswer("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start interview");
    } finally {
      setLoading(null);
    }
  };

  const submitAnswer = async () => {
    if (!session || !answer.trim()) return;
    try {
      setLoading("answer");
      setError(null);
      const data = await postJson<{ session: Session; latest_evaluation: Evaluation; final_report: FinalReport | null }>(
        "/api/interview/respond",
        {
          session_id: session.session_id,
          answer,
        }
      );
      setSession(data.session);
      setLastEvaluation(data.latest_evaluation);
      setFinalReport(data.final_report);
      setAnswer("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit answer");
    } finally {
      setLoading(null);
    }
  };

  return (
    <main className="min-h-screen px-4 py-8 md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-[28px] border border-black/10 bg-white/80 shadow-card backdrop-blur"
        >
          <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_0.9fr] md:p-10">
            <div className="space-y-4">
              <span className="inline-flex rounded-full bg-ember px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-white">
                Adaptive GenAI MVP
              </span>
              <h1 className="max-w-3xl text-4xl font-black leading-tight md:text-6xl">
                AI Interview Copilot with real-time adaptive intelligence.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-black/70 md:text-lg">
                A resume-ready LLM project that analyzes candidate fit, runs mock interviews, adapts question difficulty,
                stores memory, and produces targeted feedback.
              </p>
            </div>
            <div className="rounded-[24px] bg-ink p-6 text-sand">
              <p className="text-sm uppercase tracking-[0.28em] text-gold">What it shows</p>
              <div className="mt-4 grid gap-3 text-sm">
                {[
                  "Resume and JD intelligence",
                  "Adaptive technical + HR questioning",
                  "Persistent interview memory",
                  "Real-time answer scoring",
                  "LLM-ready modular backend",
                ].map((item) => (
                  <div key={item} className="rounded-2xl border border-white/10 px-4 py-3">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[28px] border border-black/10 bg-white/80 p-6 shadow-card backdrop-blur">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Candidate Name" value={candidateName} onChange={setCandidateName} />
              <Field label="Target Role" value={role} onChange={setRole} />
            </div>
            <div className="mt-4 grid gap-4">
              <TextAreaField label="Resume Text" value={resumeText} onChange={setResumeText} />
              <TextAreaField label="Job Description" value={jobDescription} onChange={setJobDescription} />
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={analyzeProfile}
                disabled={loading !== null}
                className="rounded-full bg-spruce px-5 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading === "analyze" ? "Analyzing..." : "Analyze Fit"}
              </button>
              <button
                onClick={startInterview}
                disabled={loading !== null}
                className="rounded-full bg-ember px-5 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading === "interview" ? "Starting..." : "Start Interview"}
              </button>
            </div>

            {error ? <p className="mt-4 text-sm font-medium text-red-600">{error}</p> : null}
          </div>

          <div className="rounded-[28px] border border-black/10 bg-[#f6efe6] p-6 shadow-card">
            <p className="text-sm uppercase tracking-[0.28em] text-black/55">Match Analysis</p>
            {analysis ? (
              <div className="mt-4 space-y-5">
                <div>
                  <div className="flex items-end justify-between">
                    <span className="text-sm font-medium text-black/65">Alignment Score</span>
                    <span className="text-4xl font-black">{analysis.match_score}%</span>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-black/10">
                    <div className="h-full rounded-full bg-ember" style={{ width: `${analysis.match_score}%` }} />
                  </div>
                </div>
                <p className="text-sm leading-6 text-black/70">{analysis.summary}</p>
                <SkillChips title="Matched Skills" items={analysis.matched_skills} tone="dark" />
                <SkillChips title="Missing Skills" items={analysis.missing_skills} tone="warm" />
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-black/60">
                Run analysis to see skill overlap, growth areas, and the interview focus generated from your resume and target role.
              </p>
            )}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-[28px] border border-black/10 bg-white/80 p-6 shadow-card backdrop-blur">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-black/55">Interview Session</p>
                <h2 className="mt-2 text-2xl font-bold">Adaptive mock interview</h2>
              </div>
              {session ? (
                <div className="rounded-full bg-black px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white">
                  Difficulty L{session.difficulty_level}
                </div>
              ) : null}
            </div>

            <AnimatePresence mode="wait">
              {session?.next_question ? (
                <motion.div
                  key={session.next_question.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-5 rounded-[24px] border border-black/10 bg-[#fffaf4] p-5"
                >
                  <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-black/55">
                    <span>{session.next_question.category}</span>
                    <span>{session.next_question.difficulty}</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold leading-8">{session.next_question.prompt}</p>
                  <TextAreaField
                    label="Your Answer"
                    value={answer}
                    onChange={setAnswer}
                    rows={7}
                  />
                  <button
                    onClick={submitAnswer}
                    disabled={loading !== null || !answer.trim()}
                    className="mt-3 rounded-full bg-ink px-5 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading === "answer" ? "Evaluating..." : "Submit Answer"}
                  </button>
                </motion.div>
              ) : (
                <div className="mt-5 rounded-[24px] border border-dashed border-black/15 bg-[#fffaf4] p-5 text-sm leading-7 text-black/65">
                  Start an interview to receive adaptive questions focused on your resume gaps and target role.
                </div>
              )}
            </AnimatePresence>

            {session?.turns?.length ? (
              <div className="mt-6 space-y-3">
                <p className="text-sm uppercase tracking-[0.24em] text-black/55">Recent Turns</p>
                {session.turns.slice(-3).reverse().map((turn) => (
                  <div key={turn.question.id} className="rounded-[20px] border border-black/10 p-4">
                    <p className="text-sm font-semibold">{turn.question.prompt}</p>
                    <p className="mt-2 text-sm leading-6 text-black/70">{turn.answer}</p>
                    <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-ember">
                      Score {turn.evaluation.score} | {turn.evaluation.confidence} confidence
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-6">
            <div className="rounded-[28px] border border-black/10 bg-white/80 p-6 shadow-card backdrop-blur">
              <p className="text-sm uppercase tracking-[0.28em] text-black/55">Live Feedback</p>
              {lastEvaluation ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-end justify-between">
                    <span className="text-sm font-medium text-black/65">Response Score</span>
                    <span className="text-4xl font-black">{lastEvaluation.score}</span>
                  </div>
                  <SkillChips title="Signals" items={lastEvaluation.signals} tone="dark" />
                  <p className="rounded-2xl bg-[#f6efe6] p-4 text-sm leading-6 text-black/75">
                    {lastEvaluation.improvement_tip}
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-black/60">
                  Submit an answer to see scoring signals, confidence level, and coaching feedback.
                </p>
              )}
            </div>

            <div className="rounded-[28px] border border-black/10 bg-ink p-6 text-sand shadow-card">
              <p className="text-sm uppercase tracking-[0.28em] text-gold">Final Report</p>
              {finalReport ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-end justify-between">
                    <span className="text-sm font-medium text-sand/70">Interview Readiness</span>
                    <span className="text-3xl font-black">{finalReport.readiness}</span>
                  </div>
                  <p className="text-sm leading-6 text-sand/80">{finalReport.summary}</p>
                  <SkillChips title="Strengths" items={finalReport.strengths} tone="light" />
                  <SkillChips title="Weak Topics" items={finalReport.weak_topics} tone="light" />
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Study Plan</p>
                    {finalReport.study_plan.map((item) => (
                      <div key={item} className="rounded-2xl border border-white/10 px-4 py-3 text-sm text-sand/85">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-sand/75">
                  After five interview turns, the copilot generates a readiness summary and a focused improvement plan.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-black/75">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none transition focus:border-ember"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 6,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="mt-4 grid gap-2 text-sm font-medium text-black/75">
      {label}
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[140px] rounded-[22px] border border-black/10 bg-white px-4 py-3 leading-7 outline-none transition focus:border-ember"
      />
    </label>
  );
}

function SkillChips({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "dark" | "warm" | "light";
}) {
  const styles = {
    dark: "bg-black text-white",
    warm: "bg-ember text-white",
    light: "bg-white/10 text-sand border border-white/10",
  };
  const titleStyle = tone === "light" ? "text-sand/60" : "text-black/60";
  const emptyStyle = tone === "light" ? "text-sand/70" : "text-black/55";

  return (
    <div className="space-y-3">
      <p className={`text-xs font-semibold uppercase tracking-[0.22em] ${titleStyle}`}>{title}</p>
      <div className="flex flex-wrap gap-2">
        {items.length ? (
          items.map((item) => (
            <span key={item} className={`rounded-full px-3 py-2 text-xs font-semibold ${styles[tone]}`}>
              {item}
            </span>
          ))
        ) : (
          <span className={`text-sm ${emptyStyle}`}>No items yet.</span>
        )}
      </div>
    </div>
  );
}
