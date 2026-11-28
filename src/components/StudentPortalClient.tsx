"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  RotateCcw,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import { MathContent } from "@/components/MathContent";
import { PortalNavbar } from "@/components/PortalNavbar";

interface DailyQuestion {
  id: string;
  orderIndex: number;
  topic: string;
  difficulty: string;
  type: "MC" | "SHORT";
  prompt: string;
  options: string[];
  correctAnswer?: string;
  explanation?: string;
  userAnswer?: string;
  isCorrect?: boolean;
}

interface DailyResponse {
  dateKey: string;
  displayDate: string;
  streakCount: number;
  completedToday: boolean;
  pendingMistakesCount: number;
  challenge: {
    id: string;
    dateKey: string;
    title: string;
    questions: DailyQuestion[];
  } | null;
  submission: {
    id: string;
    score: number;
    total: number;
    completedAt: string;
  } | null;
}

interface MistakeRecord {
  id: string;
  status: "NEEDS_REVIEW" | "MASTERED";
  wrongCount: number;
  lastAttemptAt: string;
  question: {
    id: string;
    topic: string;
    difficulty: string;
    type: "MC" | "SHORT";
    prompt: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  };
}

interface StudentPortalClientProps {
  userName: string;
  classLabel: string;
  initialStreak: number;
}

function difficultyBadge(diff: string) {
  switch (diff) {
    case "EASY":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "HARD":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    default:
      return "bg-amber-50 text-amber-700 ring-amber-200";
  }
}

export function StudentPortalClient({
  userName,
  classLabel,
  initialStreak,
}: StudentPortalClientProps) {
  const [activeTab, setActiveTab] = useState<"daily" | "mistakes">("daily");
  const [streakCount, setStreakCount] = useState(initialStreak);

  // Daily 5 state
  const [dailyData, setDailyData] = useState<DailyResponse | null>(null);
  const [dailyLoading, setDailyLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Mistake Review state
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [mistakeTopics, setMistakeTopics] = useState<string[]>([]);
  const [mistakeCounts, setMistakeCounts] = useState({
    all: 0,
    needsReview: 0,
    mastered: 0,
  });
  const [topicFilter, setTopicFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("NEEDS_REVIEW");
  const [mistakesLoading, setMistakesLoading] = useState(false);
  const [retryInputs, setRetryInputs] = useState<Record<string, string>>({});
  const [retryResults, setRetryResults] = useState<
    Record<
      string,
      { isCorrect: boolean; correctAnswer: string; explanation: string }
    >
  >({});
  const [retryBusyId, setRetryBusyId] = useState<string | null>(null);

  const loadDaily = useCallback(async () => {
    setDailyLoading(true);
    try {
      const res = await fetch("/api/student/daily");
      if (res.ok) {
        const data: DailyResponse = await res.json();
        setDailyData(data);
        setStreakCount(data.streakCount);
        setMistakeCounts((prev) => ({
          ...prev,
          needsReview: data.pendingMistakesCount,
        }));
      }
    } finally {
      setDailyLoading(false);
    }
  }, []);

  const loadMistakes = useCallback(async () => {
    setMistakesLoading(true);
    try {
      const params = new URLSearchParams({
        topic: topicFilter,
        status: statusFilter,
      });
      const res = await fetch(`/api/student/mistakes?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMistakes(data.mistakes || []);
        setMistakeTopics(data.topics || []);
        if (data.counts) setMistakeCounts(data.counts);
      }
    } finally {
      setMistakesLoading(false);
    }
  }, [topicFilter, statusFilter]);

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  useEffect(() => {
    if (activeTab === "mistakes") {
      loadMistakes();
    }
  }, [activeTab, loadMistakes]);

  async function handleSubmitDaily() {
    if (!dailyData?.challenge) return;
    const total = dailyData.challenge.questions.length;
    const answeredCount = dailyData.challenge.questions.filter((q) =>
      (answers[q.id] || "").trim()
    ).length;

    if (answeredCount < total) {
      setSubmitError(
        `Please answer all ${total} questions before submitting (${answeredCount}/${total} answered).`
      );
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/student/daily/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: dailyData.challenge.id,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Failed to submit answers.");
        return;
      }
      await loadDaily();
    } catch {
      setSubmitError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRetryCheck(mistakeId: string) {
    const userAnswer = (retryInputs[mistakeId] || "").trim();
    if (!userAnswer) return;
    setRetryBusyId(mistakeId);
    try {
      const res = await fetch(`/api/student/mistakes/${mistakeId}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userAnswer }),
      });
      if (res.ok) {
        const data = await res.json();
        setRetryResults((prev) => ({ ...prev, [mistakeId]: data }));
      }
    } finally {
      setRetryBusyId(null);
    }
  }

  async function handleToggleMastered(
    mistakeId: string,
    nextStatus: "MASTERED" | "NEEDS_REVIEW"
  ) {
    setRetryBusyId(mistakeId);
    try {
      const res = await fetch(`/api/student/mistakes/${mistakeId}/retry`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await loadMistakes();
      }
    } finally {
      setRetryBusyId(null);
    }
  }

  const questions = dailyData?.challenge?.questions ?? [];
  const answeredCount = questions.filter((q) =>
    (answers[q.id] || "").trim()
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <PortalNavbar
        name={userName}
        role="STUDENT"
        classLabel={classLabel}
        streakCount={streakCount}
      />

      <main className="mx-auto max-w-3xl px-4 pt-6">
        {/* Hero Status Card */}
        <section className="mb-6 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white shadow-md sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                {dailyData?.displayDate || "Today"} · HKT
              </p>
              <h1 className="mt-1 text-xl font-bold sm:text-2xl">
                Hi {userName}, ready for Daily 5?
              </h1>
              <p className="mt-1 text-xs text-indigo-100 sm:text-sm">
                New Form 3 Mathematics questions unlock every day at 00:00 HKT.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-white/15 px-3.5 py-2 text-center backdrop-blur">
                <div className="flex items-center justify-center gap-1 text-lg font-bold">
                  <Flame className="h-5 w-5 fill-amber-300 text-amber-300" />
                  {streakCount}
                </div>
                <div className="text-[11px] text-indigo-100">Day Streak</div>
              </div>
              <div className="rounded-xl bg-white/15 px-3.5 py-2 text-center backdrop-blur">
                <div className="text-lg font-bold">
                  {dailyData?.completedToday
                    ? `${dailyData.submission?.score}/${dailyData.submission?.total}`
                    : "0/5"}
                </div>
                <div className="text-[11px] text-indigo-100">
                  {dailyData?.completedToday ? "Completed" : "Today"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Tab Navigation */}
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("daily")}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
              activeTab === "daily"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Daily Challenge
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("mistakes")}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
              activeTab === "mistakes"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            Mistake Review
            {mistakeCounts.needsReview > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  activeTab === "mistakes"
                    ? "bg-white/20 text-white"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                {mistakeCounts.needsReview}
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: DAILY 5 CHALLENGE */}
        {activeTab === "daily" && (
          <div className="space-y-4">
            {dailyLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading today&apos;s Daily 5 questions...
              </div>
            ) : !dailyData?.challenge ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                No questions have been scheduled yet. Please check back later.
              </div>
            ) : (
              <>
                {/* Completed Summary Banner OR Progress Bar */}
                {dailyData.completedToday && dailyData.submission ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                        <Award className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-emerald-900">
                          Daily Challenge Completed! Score:{" "}
                          {dailyData.submission.score} /{" "}
                          {dailyData.submission.total} (
                          {Math.round(
                            (dailyData.submission.score /
                              dailyData.submission.total) *
                              100
                          )}
                          %)
                        </div>
                        <div className="text-xs text-emerald-700">
                          Review the step-by-step solutions below. Any wrong
                          questions have been saved to your Mistake Review.
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>Progress</span>
                      <span>
                        {answeredCount} / {questions.length} answered
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                        style={{
                          width: `${
                            questions.length > 0
                              ? (answeredCount / questions.length) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Questions List */}
                {questions.map((q) => {
                  const isSubmitted = dailyData.completedToday;
                  const currentValue = isSubmitted
                    ? q.userAnswer || ""
                    : answers[q.id] || "";

                  return (
                    <article
                      key={q.id}
                      className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                        isSubmitted
                          ? q.isCorrect
                            ? "border-emerald-200"
                            : "border-rose-200"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
                            Q{q.orderIndex}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {q.topic}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${difficultyBadge(
                              q.difficulty
                            )}`}
                          >
                            {q.difficulty}
                          </span>
                        </div>

                        {isSubmitted && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              q.isCorrect
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {q.isCorrect ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Correct
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" />
                                Incorrect
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Question Prompt (KaTeX) */}
                      <div className="mb-4 text-sm text-slate-900 sm:text-base">
                        <MathContent content={q.prompt} />
                      </div>

                      {/* MC Options or Short Input */}
                      {q.type === "MC" ? (
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {q.options.map((opt, idx) => {
                            const letter = String.fromCharCode(65 + idx);
                            const isSelected = currentValue === opt;
                            const isCorrectOpt =
                              isSubmitted && q.correctAnswer === opt;

                            let optionStyle =
                              "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40";
                            if (isSubmitted) {
                              if (isCorrectOpt) {
                                optionStyle =
                                  "border-emerald-500 bg-emerald-50 text-emerald-900";
                              } else if (isSelected && !q.isCorrect) {
                                optionStyle =
                                  "border-rose-400 bg-rose-50 text-rose-900";
                              } else {
                                optionStyle =
                                  "border-slate-200 bg-slate-50/60 opacity-75";
                              }
                            } else if (isSelected) {
                              optionStyle =
                                "border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-100";
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={isSubmitted}
                                onClick={() =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: opt,
                                  }))
                                }
                                className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition ${optionStyle}`}
                              >
                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                    isSelected
                                      ? "bg-indigo-600 text-white"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  {letter}
                                </span>
                                <MathContent content={opt} inline />
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div>
                          <label className="mb-1.5 block text-xs font-medium text-slate-500">
                            Your Answer (Short Question)
                          </label>
                          <input
                            type="text"
                            disabled={isSubmitted}
                            value={currentValue}
                            onChange={(e) =>
                              setAnswers((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            placeholder="Type your answer (e.g. -1/2, x >= -3, 48)"
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
                          />
                        </div>
                      )}

                      {/* Explanation Box after Submission */}
                      {isSubmitted && (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                            <span>Correct Answer:</span>
                            <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800 normal-case">
                              <MathContent
                                content={q.correctAnswer || ""}
                                inline
                              />
                            </span>
                          </div>
                          <div className="text-slate-700">
                            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                              Step-by-step Explanation
                            </div>
                            <MathContent content={q.explanation || ""} />
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}

                {/* Submit Button */}
                {!dailyData.completedToday && (
                  <div className="pt-2">
                    {submitError && (
                      <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        {submitError}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitDaily}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      {submitting
                        ? "Grading your answers..."
                        : "Submit Daily 5 Challenge"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: MISTAKE REVIEW */}
        {activeTab === "mistakes" && (
          <div className="space-y-4">
            {/* Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {
                      key: "NEEDS_REVIEW",
                      label: `Needs Review (${mistakeCounts.needsReview})`,
                    },
                    {
                      key: "MASTERED",
                      label: `Mastered (${mistakeCounts.mastered})`,
                    },
                    { key: "ALL", label: `All (${mistakeCounts.all})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setStatusFilter(item.key)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      statusFilter === item.key
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="ALL">All F.3 Math Topics</option>
                {mistakeTopics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {mistakesLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading your mistake book...
              </div>
            ) : mistakes.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <Sparkles className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
                <div className="text-sm font-semibold text-slate-800">
                  No questions in this view!
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Keep practicing your Daily 5 to maintain your F.3 Math mastery.
                </p>
              </div>
            ) : (
              mistakes.map((m) => {
                const q = m.question;
                const retryVal = retryInputs[m.id] || "";
                const res = retryResults[m.id];

                return (
                  <article
                    key={m.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {q.topic}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${difficultyBadge(
                            q.difficulty
                          )}`}
                        >
                          {q.difficulty}
                        </span>
                        <span className="text-xs text-slate-400">
                          Missed {m.wrongCount}×
                        </span>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          m.status === "MASTERED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {m.status === "MASTERED" ? "Mastered" : "Needs Review"}
                      </span>
                    </div>

                    <div className="mb-4 text-sm text-slate-900 sm:text-base">
                      <MathContent content={q.prompt} />
                    </div>

                    {/* Retry Input Area */}
                    {q.type === "MC" ? (
                      <div className="mb-3 grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setRetryInputs((prev) => ({
                                ...prev,
                                [m.id]: opt,
                              }))
                            }
                            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                              retryVal === opt
                                ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                                : "border-slate-200 hover:border-indigo-300"
                            }`}
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <MathContent content={opt} inline />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={retryVal}
                        onChange={(e) =>
                          setRetryInputs((prev) => ({
                            ...prev,
                            [m.id]: e.target.value,
                          }))
                        }
                        placeholder="Retry your answer here..."
                        className="mb-3 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!retryVal.trim() || retryBusyId === m.id}
                        onClick={() => handleRetryCheck(m.id)}
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                      >
                        Check Retry Answer
                      </button>

                      {res?.isCorrect && m.status !== "MASTERED" && (
                        <button
                          type="button"
                          disabled={retryBusyId === m.id}
                          onClick={() => handleToggleMastered(m.id, "MASTERED")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark as Mastered
                        </button>
                      )}

                      {m.status === "MASTERED" && (
                        <button
                          type="button"
                          disabled={retryBusyId === m.id}
                          onClick={() =>
                            handleToggleMastered(m.id, "NEEDS_REVIEW")
                          }
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Move Back to Review
                        </button>
                      )}
                    </div>

                    {/* Retry Feedback & Explanation */}
                    {res && (
                      <div
                        className={`mt-4 rounded-xl border p-4 text-sm ${
                          res.isCorrect
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-rose-200 bg-rose-50"
                        }`}
                      >
                        <div className="mb-2 flex items-center gap-1.5 font-semibold">
                          {res.isCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span className="text-emerald-800">
                                Great job! You got it right — you can now mark
                                this question as Mastered.
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-rose-600" />
                              <span className="text-rose-800">
                                Not quite yet. Check the solution below and try
                                again.
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mb-1.5 text-xs font-semibold text-slate-700">
                          Correct Answer:{" "}
                          <MathContent content={res.correctAnswer} inline />
                        </div>
                        <div className="text-slate-700">
                          <MathContent content={res.explanation} />
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}
