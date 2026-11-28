"use client";

import { useState } from "react";
import {
  CalendarPlus,
  Check,
  Edit3,
  Eye,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { MathContent } from "@/components/MathContent";

interface DraftQuestion {
  question: string;
  options: string[];
  correct_answer: string;
  accepted_answers: string[];
  explanation: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  type: "MC" | "SHORT";
}

const F3_MATH_TOPICS = [
  "Laws of Indices",
  "Factorization",
  "Linear Inequalities",
  "Trigonometry",
  "Coordinate Geometry",
  "Mensuration",
  "Percentages",
  "Simultaneous Equations",
  "Congruence and Similarity",
  "Quadrilaterals",
];

export function AiGeneratorTab() {
  const [topic, setTopic] = useState("Trigonometry");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">(
    "MEDIUM"
  );
  const [type, setType] = useState<"MC" | "SHORT">("MC");
  const [count, setCount] = useState(3);
  const [extraInstruction, setExtraInstruction] = useState("");

  const [generating, setGenerating] = useState(false);
  const [regenIndex, setRegenIndex] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Schedule controls
  const [scheduleDate, setScheduleDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [scheduleClass, setScheduleClass] = useState("ALL");
  const [saving, setSaving] = useState(false);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setStatusMsg(null);
    setEditingIndex(null);

    try {
      const res = await fetch("/api/teacher/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          difficulty,
          type,
          count,
          extraInstruction,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate questions.");
        return;
      }
      setDrafts(data.questions || []);
    } catch {
      setError("Network error while contacting the AI generator.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleRegenerateSingle(index: number) {
    const target = drafts[index];
    if (!target) return;
    setRegenIndex(index);
    setError(null);

    try {
      const res = await fetch("/api/teacher/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: target.topic,
          difficulty: target.difficulty,
          type: target.type,
          count: 1,
          extraInstruction,
          avoidPrompt: target.question,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to regenerate question.");
        return;
      }
      if (data.questions?.[0]) {
        setDrafts((prev) =>
          prev.map((item, i) => (i === index ? data.questions[0] : item))
        );
      }
    } finally {
      setRegenIndex(null);
    }
  }

  function updateDraft(index: number, patch: Partial<DraftQuestion>) {
    setDrafts((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }

  function removeDraft(index: number) {
    setDrafts((prev) => prev.filter((_, i) => i !== index));
    if (editingIndex === index) setEditingIndex(null);
  }

  async function handleSaveToBank() {
    if (drafts.length === 0) return;
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/teacher/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format: "json",
          content: JSON.stringify(drafts),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save to Question Bank.");
        return;
      }
      setStatusMsg(
        `Saved ${data.importedCount} verified question(s) to the Question Bank!`
      );
      setDrafts([]);
    } finally {
      setSaving(false);
    }
  }

  async function handleScheduleDaily() {
    if (drafts.length === 0) return;
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/teacher/daily-challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateKey: scheduleDate,
          targetClass: scheduleClass,
          draftQuestions: drafts.slice(0, 5),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to schedule Daily Challenge.");
        return;
      }
      setStatusMsg(
        `Saved to Question Bank & scheduled ${Math.min(
          drafts.length,
          5
        )} question(s) for ${scheduleDate} (${scheduleClass})!`
      );
      setDrafts([]);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Generator Controls Card */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              AI F.3 Math Question Generator (Gemini Structured Outputs)
            </h2>
            <p className="text-xs text-slate-500">
              Server-side Gemini API with live KaTeX preview and Human-in-the-Loop
              review before saving
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              F.3 Math Topic
            </label>
            <input
              list="f3-math-topics"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <datalist id="f3-math-topics">
              {F3_MATH_TOPICS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD")
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Question Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "MC" | "SHORT")}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="MC">Multiple Choice (MC)</option>
              <option value="SHORT">Short Question</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Quantity (1–5)
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Optional Guidance (e.g. &quot;Include word problems with angles of
            elevation&quot;)
          </label>
          <input
            type="text"
            value={extraInstruction}
            onChange={(e) => setExtraInstruction(e.target.value)}
            placeholder="Optional curriculum focus or distractor notes..."
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {generating ? "Generating with Gemini..." : "Generate Preview Drafts"}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* Human-in-the-Loop Preview Cards */}
      {drafts.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4">
            <div>
              <div className="text-sm font-bold text-violet-950">
                Review Mode ({drafts.length} draft question
                {drafts.length > 1 ? "s" : ""})
              </div>
              <div className="text-xs text-violet-700">
                Verify LaTeX rendering and solutions below. Edit or regenerate
                any question before saving.
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveToBank}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                Save to Question Bank
              </button>

              <div className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-2 py-1">
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="text-xs focus:outline-none"
                />
                <input
                  type="text"
                  value={scheduleClass}
                  onChange={(e) => setScheduleClass(e.target.value)}
                  className="w-14 border-l border-slate-200 pl-1.5 text-xs uppercase focus:outline-none"
                  title="Target Class (ALL or e.g. 3A)"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleScheduleDaily}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Schedule
                </button>
              </div>
            </div>
          </div>

          {drafts.map((draft, idx) => {
            const isEditing = editingIndex === idx;
            const isRegenerating = regenIndex === idx;

            return (
              <article
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-xs font-bold text-violet-700">
                      {idx + 1}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {draft.topic}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                      {draft.difficulty}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {draft.type}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingIndex(isEditing ? null : idx)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isEditing ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Preview
                        </>
                      ) : (
                        <>
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isRegenerating}
                      onClick={() => handleRegenerateSingle(idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 hover:bg-violet-100 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          isRegenerating ? "animate-spin" : ""
                        }`}
                      />
                      Regenerate
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDraft(idx)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Discard draft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-600">
                        Question (LaTeX)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.question}
                        onChange={(e) =>
                          updateDraft(idx, { question: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 p-2.5 font-mono"
                      />
                    </div>
                    {draft.type === "MC" && (
                      <div className="grid grid-cols-2 gap-2">
                        {draft.options.map((opt, optIdx) => (
                          <input
                            key={optIdx}
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...draft.options];
                              nextOpts[optIdx] = e.target.value;
                              updateDraft(idx, { options: nextOpts });
                            }}
                            className="rounded-xl border border-slate-300 px-3 py-1.5 font-mono"
                          />
                        ))}
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block font-semibold text-slate-600">
                        Correct Answer
                      </label>
                      <input
                        type="text"
                        value={draft.correct_answer}
                        onChange={(e) =>
                          updateDraft(idx, { correct_answer: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 px-3 py-1.5 font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-600">
                        Explanation (Markdown + LaTeX)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.explanation}
                        onChange={(e) =>
                          updateDraft(idx, { explanation: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 p-2.5 font-mono"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="text-sm text-slate-900">
                      <MathContent content={draft.question} />
                    </div>

                    {draft.type === "MC" && draft.options.length > 0 && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {draft.options.map((opt, optIdx) => {
                          const isAns = opt === draft.correct_answer;
                          return (
                            <div
                              key={optIdx}
                              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                                isAns
                                  ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-900"
                                  : "border-slate-200 bg-slate-50 text-slate-700"
                              }`}
                            >
                              <span className="font-bold">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <MathContent content={opt} inline />
                              {isAns && (
                                <Check className="ml-auto h-3.5 w-3.5 text-emerald-600" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                      <div className="mb-1.5 font-semibold text-emerald-800">
                        Correct Answer:{" "}
                        <MathContent content={draft.correct_answer} inline />
                      </div>
                      <div className="text-slate-700">
                        <MathContent content={draft.explanation} />
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
