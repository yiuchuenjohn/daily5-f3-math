"use client";

import { useEffect, useState, useCallback } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Flame,
  TrendingUp,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MathContent } from "@/components/MathContent";

interface OverviewData {
  dateKey: string;
  displayDate: string;
  summary: {
    totalStudents: number;
    totalCompletedToday: number;
    overallCompletionRate: number;
    overallAvgScorePct: number | null;
    totalQuestions: number;
  };
  classStats: Array<{
    className: string;
    totalStudents: number;
    completedCount: number;
    completionRate: number;
    avgScorePct: number | null;
  }>;
  notCompletedStudents: Array<{
    id: string;
    name: string;
    className: string;
    classNo: string;
    streakCount: number;
  }>;
}

interface AnalyticsData {
  topicMastery: Array<{
    topic: string;
    totalAttempts: number;
    accuracyPct: number;
  }>;
  frequentMistakes: Array<{
    questionId: string;
    topic: string;
    difficulty: string;
    prompt: string;
    correctAnswer: string;
    totalAttempts: number;
    wrongCount: number;
    errorRatePct: number;
  }>;
  studentDirectory: Array<{
    id: string;
    name: string;
    className: string;
    classNo: string;
    streakCount: number;
    submissionsCount: number;
    totalAttempts: number;
    accuracyPct: number | null;
  }>;
}

interface StudentReport {
  student: {
    id: string;
    name: string;
    email: string | null;
    className: string | null;
    classNo: string | null;
    streakCount: number;
  };
  summary: {
    totalAttempts: number;
    overallAccuracyPct: number | null;
    submissionsCount: number;
    pendingMistakes: number;
    masteredMistakes: number;
  };
  topicBreakdown: Array<{
    topic: string;
    total: number;
    accuracyPct: number;
  }>;
  progressTrend: Array<{
    dateKey: string;
    score: number;
    total: number;
    scorePct: number;
  }>;
  recentAttempts: Array<{
    id: string;
    createdAt: string;
    topic: string;
    difficulty: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
  }>;
}

const SAMPLE_STUDENT_CSV = `name,className,classNo,email,password
Wong Ka Ming,3A,03,3a03@daily5math.edu.hk,Student123!
Lam Wing Yan,3B,06,3b06@daily5math.edu.hk,Student123!`;

export function OverviewAndAnalyticsTab({
  mode,
}: {
  mode: "overview" | "analytics";
}) {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  // Individual Student Report Drawer/Modal
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null
  );
  const [studentReport, setStudentReport] = useState<StudentReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Bulk CSV Student Import Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_STUDENT_CSV);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, anRes] = await Promise.all([
        fetch("/api/teacher/overview"),
        fetch("/api/teacher/analytics"),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (anRes.ok) setAnalytics(await anRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function openStudentReport(id: string) {
    setSelectedStudentId(id);
    setReportLoading(true);
    setStudentReport(null);
    try {
      const res = await fetch(`/api/teacher/students/${id}`);
      if (res.ok) setStudentReport(await res.json());
    } finally {
      setReportLoading(false);
    }
  }

  async function handleStudentCsvImport() {
    setImporting(true);
    setImportMessage(null);
    try {
      const res = await fetch("/api/teacher/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportMessage(data.error || "Import failed.");
      } else {
        setImportMessage(
          `Imported successfully: ${data.created} created, ${data.updated} updated${
            data.skipped?.length ? ` (${data.skipped.length} skipped)` : ""
          }.`
        );
        await loadData();
      }
    } finally {
      setImporting(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading classroom data...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {mode === "overview" && overview && (
        <>
          {/* Header Row with CSV Student Import */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Daily Overview · {overview.displayDate} (HKT)
              </h2>
              <p className="text-xs text-slate-500">
                Real-time completion rate, average score, and pending student list
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowImportModal(true);
                setImportMessage(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Students (CSV)
            </button>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Today&apos;s Completion Rate
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-indigo-600">
                  {overview.summary.overallCompletionRate}%
                </span>
                <span className="text-xs text-slate-500">
                  ({overview.summary.totalCompletedToday}/
                  {overview.summary.totalStudents})
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Today&apos;s Average Score
              </div>
              <div className="mt-2 text-3xl font-bold text-emerald-600">
                {overview.summary.overallAvgScorePct !== null
                  ? `${overview.summary.overallAvgScorePct}%`
                  : "—"}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Not Completed Today
              </div>
              <div className="mt-2 text-3xl font-bold text-rose-600">
                {overview.notCompletedStudents.length}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Question Bank Size
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {overview.summary.totalQuestions}
              </div>
            </div>
          </div>

          {/* Class Breakdown + Not Completed List */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-indigo-600" />
                Class Completion &amp; Average Score
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="pb-2 font-semibold">Class</th>
                      <th className="pb-2 font-semibold">Completed</th>
                      <th className="pb-2 font-semibold">Rate</th>
                      <th className="pb-2 text-right font-semibold">Avg Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.classStats.map((cls) => (
                      <tr key={cls.className}>
                        <td className="py-3 font-semibold text-slate-900">
                          {cls.className}
                        </td>
                        <td className="py-3 text-slate-600">
                          {cls.completedCount} / {cls.totalStudents}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-indigo-600"
                                style={{ width: `${cls.completionRate}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-slate-700">
                              {cls.completionRate}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 text-right font-semibold text-slate-800">
                          {cls.avgScorePct !== null ? `${cls.avgScorePct}%` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <AlertCircle className="h-4 w-4 text-rose-500" />
                Students Not Yet Completed Today (
                {overview.notCompletedStudents.length})
              </h3>
              {overview.notCompletedStudents.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  All students have completed today&apos;s Daily 5!
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {overview.notCompletedStudents.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {s.className} #{s.classNo}
                        </span>
                        <span className="font-medium text-slate-900">
                          {s.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openStudentReport(s.id)}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        View Report
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      {mode === "analytics" && analytics && (
        <>
          {/* Topic Mastery Bar Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 className="h-4 w-4 text-indigo-600" />
              Topic Mastery (Average Accuracy %)
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Sorted from lowest to highest accuracy to highlight weak F.3 Math
              topics for classroom follow-up
            </p>
            {analytics.topicMastery.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No student attempt data yet.
              </p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.topicMastery}
                    margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="topic"
                      tick={{ fontSize: 11, fill: "#475569" }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: "#475569" }}
                    />
                    <Tooltip
                      formatter={(val: number) => [`${val}%`, "Accuracy"]}
                    />
                    <Bar
                      dataKey="accuracyPct"
                      fill="#4f46e5"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* High-Frequency Mistakes + Student Directory */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <AlertCircle className="h-4 w-4 text-rose-500" />
                High-Frequency Mistakes Leaderboard
              </h3>
              {analytics.frequentMistakes.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No incorrect attempts recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {analytics.frequentMistakes.map((item, idx) => (
                    <div
                      key={item.questionId}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-rose-600">
                            #{idx + 1}
                          </span>
                          <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-700">
                            {item.topic}
                          </span>
                          <span className="text-slate-500">
                            {item.difficulty}
                          </span>
                        </div>
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-700">
                          {item.wrongCount} wrong ({item.errorRatePct}%)
                        </span>
                      </div>
                      <div className="text-sm text-slate-800">
                        <MathContent content={item.prompt} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <User className="h-4 w-4 text-indigo-600" />
                Individual Student Reports
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="pb-2">Student</th>
                      <th className="pb-2">Streak</th>
                      <th className="pb-2">Accuracy</th>
                      <th className="pb-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.studentDirectory.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5">
                          <div className="font-semibold text-slate-900">
                            {s.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {s.className} #{s.classNo} · {s.submissionsCount}{" "}
                            submissions
                          </div>
                        </td>
                        <td className="py-2.5">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            {s.streakCount}d
                          </span>
                        </td>
                        <td className="py-2.5 font-semibold text-slate-700">
                          {s.accuracyPct !== null ? `${s.accuracyPct}%` : "—"}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => openStudentReport(s.id)}
                            className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}

      {/* Individual Student Report Modal */}
      {selectedStudentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {studentReport
                    ? `${studentReport.student.name} (${studentReport.student.className} #${studentReport.student.classNo})`
                    : "Student Report"}
                </h3>
                <p className="text-xs text-slate-500">
                  Individual strengths, weaknesses, and progress trend
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reportLoading || !studentReport ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading student report...
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">
                      Overall Accuracy
                    </div>
                    <div className="mt-1 text-xl font-bold text-indigo-600">
                      {studentReport.summary.overallAccuracyPct !== null
                        ? `${studentReport.summary.overallAccuracyPct}%`
                        : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">
                      Streak
                    </div>
                    <div className="mt-1 text-xl font-bold text-amber-600">
                      {studentReport.student.streakCount}d
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">
                      Pending Mistakes
                    </div>
                    <div className="mt-1 text-xl font-bold text-rose-600">
                      {studentReport.summary.pendingMistakes}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">
                      Mastered
                    </div>
                    <div className="mt-1 text-xl font-bold text-emerald-600">
                      {studentReport.summary.masteredMistakes}
                    </div>
                  </div>
                </div>

                {/* Progress Trend Line Chart */}
                {studentReport.progressTrend.length > 0 && (
                  <div>
                    <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                      <TrendingUp className="h-4 w-4 text-indigo-600" />
                      Daily 5 Score Trend (%)
                    </h4>
                    <div className="h-48 w-full rounded-xl border border-slate-100 p-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={studentReport.progressTrend}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="dateKey" tick={{ fontSize: 11 }} />
                          <YAxis
                            domain={[0, 100]}
                            tickFormatter={(v) => `${v}%`}
                            tick={{ fontSize: 11 }}
                          />
                          <Tooltip
                            formatter={(val: number) => [`${val}%`, "Score"]}
                          />
                          <Line
                            type="monotone"
                            dataKey="scorePct"
                            stroke="#4f46e5"
                            strokeWidth={2.5}
                            dot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Topic Breakdown */}
                {studentReport.topicBreakdown.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                      Topic Strengths &amp; Weaknesses
                    </h4>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {studentReport.topicBreakdown.map((tb) => (
                        <div
                          key={tb.topic}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {tb.topic}
                          </span>
                          <span
                            className={`font-bold ${
                              tb.accuracyPct >= 75
                                ? "text-emerald-600"
                                : tb.accuracyPct >= 50
                                ? "text-amber-600"
                                : "text-rose-600"
                            }`}
                          >
                            {tb.accuracyPct}% ({tb.total} Qs)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Attempts */}
                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                    Recent Attempts
                  </h4>
                  {studentReport.recentAttempts.length === 0 ? (
                    <p className="text-xs text-slate-500">No attempts yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {studentReport.recentAttempts.slice(0, 8).map((a) => (
                        <div
                          key={a.id}
                          className="rounded-xl border border-slate-100 p-3 text-xs"
                        >
                          <div className="mb-1 flex items-center justify-between">
                            <span className="font-semibold text-slate-700">
                              {a.topic} · {a.difficulty}
                            </span>
                            <span
                              className={`font-bold ${
                                a.isCorrect
                                  ? "text-emerald-600"
                                  : "text-rose-600"
                              }`}
                            >
                              {a.isCorrect ? "Correct" : "Incorrect"}
                            </span>
                          </div>
                          <div className="text-slate-800">
                            <MathContent content={a.prompt} />
                          </div>
                          <div className="mt-1.5 text-slate-500">
                            Answer: <strong>{a.userAnswer || "(blank)"}</strong>{" "}
                            | Correct: <strong>{a.correctAnswer}</strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bulk CSV Student Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Bulk Import Students (CSV)
              </h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-600">
              Paste CSV rows with columns{" "}
              <code className="rounded bg-slate-100 px-1">
                name,className,classNo,email,password
              </code>
              . Existing students with the same Class &amp; Class No. will be
              updated.
            </p>
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs focus:border-indigo-500 focus:outline-none"
            />
            {importMessage && (
              <div className="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800">
                {importMessage}
              </div>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={handleStudentCsvImport}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {importing ? "Importing..." : "Import Students"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
