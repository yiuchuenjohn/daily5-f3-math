"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CalendarPlus,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { MathContent } from "@/components/MathContent";

interface BankQuestion {
  id: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  type: "MC" | "SHORT";
  prompt: string;
  options: string[];
  correctAnswer: string;
  acceptedAnswers: string[];
  explanation: string;
}

const SAMPLE_JSON_IMPORT = JSON.stringify(
  [
    {
      topic: "Simultaneous Equations",
      difficulty: "MEDIUM",
      type: "SHORT",
      question: "Solve $\\begin{cases} x + y = 7 \\\\ x - y = 1 \\end{cases}$. Find the value of $x$.",
      correct_answer: "4",
      accepted_answers: ["4", "x=4"],
      explanation: "Add the two equations: $2x = 8 \\implies x = 4$.",
    },
  ],
  null,
  2
);

const SAMPLE_CSV_IMPORT = `topic,difficulty,type,question,options,correct_answer,explanation
Laws of Indices,EASY,MC,"Simplify $a^3 \\times a^5$.","$a^8$|$a^{15}$|$2a^8$|$a^2$","$a^8$","By the law of indices, $a^m \\times a^n = a^{m+n} = a^{3+5} = a^8$."`;

export function QuestionBankTab() {
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [topicFilter, setTopicFilter] = useState("ALL");
  const [diffFilter, setDiffFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  // Selection for scheduling Daily 5
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scheduleDate, setScheduleDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [scheduleClass, setScheduleClass] = useState("ALL");
  const [scheduleMsg, setScheduleMsg] = useState<string | null>(null);

  // Add/Edit Question Modal
  const [editing, setEditing] = useState<BankQuestion | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formTopic, setFormTopic] = useState("Factorization");
  const [formDifficulty, setFormDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [formType, setFormType] = useState<"MC" | "SHORT">("MC");
  const [formPrompt, setFormPrompt] = useState("");
  const [formOptions, setFormOptions] = useState(["", "", "", ""]);
  const [formCorrect, setFormCorrect] = useState("");
  const [formAccepted, setFormAccepted] = useState("");
  const [formExplanation, setFormExplanation] = useState("");
  const [saving, setSaving] = useState(false);

  // Bulk Import Modal
  const [showImport, setShowImport] = useState(false);
  const [importFormat, setImportFormat] = useState<"json" | "csv">("json");
  const [importContent, setImportContent] = useState(SAMPLE_JSON_IMPORT);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        topic: topicFilter,
        difficulty: diffFilter,
        q: search,
      });
      const res = await fetch(`/api/teacher/questions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions || []);
        setTopics(data.topics || []);
      }
    } finally {
      setLoading(false);
    }
  }, [topicFilter, diffFilter, search]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  function openNewForm() {
    setEditing(null);
    setFormTopic("Factorization");
    setFormDifficulty("MEDIUM");
    setFormType("MC");
    setFormPrompt("");
    setFormOptions(["", "", "", ""]);
    setFormCorrect("");
    setFormAccepted("");
    setFormExplanation("");
    setShowForm(true);
  }

  function openEditForm(q: BankQuestion) {
    setEditing(q);
    setFormTopic(q.topic);
    setFormDifficulty(q.difficulty);
    setFormType(q.type);
    setFormPrompt(q.prompt);
    const padded = [...q.options, "", "", "", ""].slice(0, 4);
    setFormOptions(padded);
    setFormCorrect(q.correctAnswer);
    setFormAccepted(q.acceptedAnswers.join(", "));
    setFormExplanation(q.explanation);
    setShowForm(true);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        topic: formTopic,
        difficulty: formDifficulty,
        type: formType,
        prompt: formPrompt,
        options: formType === "MC" ? formOptions.filter((o) => o.trim()) : [],
        correctAnswer: formCorrect,
        acceptedAnswers:
          formType === "SHORT"
            ? formAccepted
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        explanation: formExplanation,
      };

      const url = editing
        ? `/api/teacher/questions/${editing.id}`
        : "/api/teacher/questions";
      const method = editing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowForm(false);
        await loadQuestions();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this question from the bank?")) return;
    const res = await fetch(`/api/teacher/questions/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await loadQuestions();
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  }

  async function handleScheduleSelected() {
    if (selectedIds.length === 0) return;
    setScheduleMsg(null);
    const res = await fetch("/api/teacher/daily-challenges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dateKey: scheduleDate,
        targetClass: scheduleClass,
        questionIds: selectedIds,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setScheduleMsg(
        `Scheduled ${selectedIds.length} question(s) for ${scheduleDate} (${scheduleClass}).`
      );
      setSelectedIds([]);
    } else {
      setScheduleMsg(data.error || "Failed to schedule.");
    }
  }

  async function handleBulkImport() {
    setImportMsg(null);
    const res = await fetch("/api/teacher/questions/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format: importFormat, content: importContent }),
    });
    const data = await res.json();
    if (res.ok) {
      setImportMsg(
        `Imported ${data.importedCount} question(s)${
          data.errors?.length ? ` (${data.errors.length} skipped)` : ""
        }.`
      );
      await loadQuestions();
    } else {
      setImportMsg(data.error || "Import failed.");
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions..."
              className="rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="ALL">All Topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="ALL">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowImport(true);
              setImportMsg(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Bulk Import (JSON/CSV)
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            New Question
          </button>
        </div>
      </div>

      {/* Schedule Selected Questions Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3">
          <div className="text-xs font-semibold text-indigo-900">
            {selectedIds.length} / 5 question(s) selected for Daily Challenge
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={scheduleClass}
              onChange={(e) => setScheduleClass(e.target.value)}
              placeholder="ALL or 3A"
              className="w-24 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs uppercase"
            />
            <button
              type="button"
              onClick={handleScheduleSelected}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Schedule Daily 5
            </button>
          </div>
        </div>
      )}

      {scheduleMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {scheduleMsg}
        </div>
      )}

      {/* Question Cards */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading question bank...
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => {
            const checked = selectedIds.includes(q.id);
            return (
              <div
                key={q.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm transition ${
                  checked ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"
                }`}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(q.id)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      title="Select for Daily Challenge (max 5)"
                    />
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {q.topic}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {q.difficulty}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {q.type}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(q)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(q.id)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="text-sm text-slate-900">
                  <MathContent content={q.prompt} />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span>
                    Answer:{" "}
                    <strong className="text-emerald-700">
                      <MathContent content={q.correctAnswer} inline />
                    </strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Question Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? "Edit Question" : "Create New F.3 Math Question"}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    Topic
                  </label>
                  <input
                    type="text"
                    required
                    value={formTopic}
                    onChange={(e) => setFormTopic(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    Difficulty
                  </label>
                  <select
                    value={formDifficulty}
                    onChange={(e) =>
                      setFormDifficulty(
                        e.target.value as "EASY" | "MEDIUM" | "HARD"
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) =>
                      setFormType(e.target.value as "MC" | "SHORT")
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    <option value="MC">Multiple Choice (MC)</option>
                    <option value="SHORT">Short Question</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-600">
                  Question Prompt (Supports LaTeX: $...$ and $$...$$)
                </label>
                <textarea
                  rows={3}
                  required
                  value={formPrompt}
                  onChange={(e) => setFormPrompt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3 font-mono"
                />
                {formPrompt && (
                  <div className="mt-1.5 rounded-xl bg-slate-50 p-3 text-sm">
                    <div className="mb-1 text-[10px] font-bold uppercase text-slate-400">
                      Live KaTeX Preview
                    </div>
                    <MathContent content={formPrompt} />
                  </div>
                )}
              </div>

              {formType === "MC" ? (
                <div className="grid grid-cols-2 gap-2">
                  {formOptions.map((opt, idx) => (
                    <div key={idx}>
                      <label className="mb-1 block font-semibold text-slate-600">
                        Option {String.fromCharCode(65 + idx)}
                      </label>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...formOptions];
                          next[idx] = e.target.value;
                          setFormOptions(next);
                        }}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">
                    Alternative Accepted Answers (comma-separated, optional)
                  </label>
                  <input
                    type="text"
                    value={formAccepted}
                    onChange={(e) => setFormAccepted(e.target.value)}
                    placeholder="e.g. -1/2, -0.5"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-600">
                  Correct Answer (Must match one Option verbatim for MC)
                </label>
                <input
                  type="text"
                  required
                  value={formCorrect}
                  onChange={(e) => setFormCorrect(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-600">
                  Step-by-step Explanation (Markdown + LaTeX)
                </label>
                <textarea
                  rows={3}
                  required
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3 font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Bulk Import Questions (JSON / CSV)
              </h3>
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setImportFormat("json");
                  setImportContent(SAMPLE_JSON_IMPORT);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  importFormat === "json"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                JSON Format
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportFormat("csv");
                  setImportContent(SAMPLE_CSV_IMPORT);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  importFormat === "csv"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                CSV Format (pipe | separates MC options)
              </button>
            </div>

            <textarea
              rows={10}
              value={importContent}
              onChange={(e) => setImportContent(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs focus:border-indigo-500 focus:outline-none"
            />

            {importMsg && (
              <div className="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800">
                {importMsg}
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Import Questions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
