"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, GraduationCap, KeyRound, Mail, UserCheck } from "lucide-react";

type LoginMode = "class" | "email";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>("class");
  const [className, setClassName] = useState("3A");
  const [classNo, setClassNo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "class"
            ? { mode: "class", className, classNo, password }
            : { mode: "email", email, password }
        ),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }

      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function fillDemoStudent(cls: string, no: string) {
    setMode("class");
    setClassName(cls);
    setClassNo(no);
    setPassword("Student123!");
    setError(null);
  }

  function fillDemoTeacher() {
    setMode("email");
    setEmail("teacher@daily5math.edu.hk");
    setPassword("Teacher123!");
    setError(null);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-emerald-50 px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
            <Calculator className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Daily5 F.3 Math Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            5 math questions a day to sharpen your Form 3 skills
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {/* Dual Mode Tabs */}
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("class");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition ${
                mode === "class"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Class &amp; No.
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("email");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition ${
                mode === "email"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Mail className="h-4 w-4" />
              Email
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "class" ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Class
                  </label>
                  <input
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="e.g. 3A"
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Class No.
                  </label>
                  <input
                    type="text"
                    value={classNo}
                    onChange={(e) => setClassNo(e.target.value)}
                    placeholder="e.g. 01"
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@daily5math.edu.hk"
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                <KeyRound className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Quick-fill Demo Accounts */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <UserCheck className="h-3.5 w-3.5" />
              Quick Demo Accounts
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={fillDemoTeacher}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-left font-medium text-indigo-800 transition hover:bg-indigo-100"
              >
                <div className="font-semibold">Teacher (Ms. Wong)</div>
                <div className="text-[11px] text-indigo-600">teacher@daily5math.edu.hk</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemoStudent("3A", "01")}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-left font-medium text-emerald-800 transition hover:bg-emerald-100"
              >
                <div className="font-semibold">Student (3A 01)</div>
                <div className="text-[11px] text-emerald-600">Chan Tai Man · Ready</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemoStudent("3A", "02")}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <div className="font-semibold">Student (3A 02)</div>
                <div className="text-[11px] text-slate-500">Lee Siu Ling · Done Today</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemoStudent("3B", "05")}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <div className="font-semibold">Student (3B 05)</div>
                <div className="text-[11px] text-slate-500">Cheung Ho Yin · New</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
