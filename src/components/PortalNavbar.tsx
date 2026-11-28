"use client";

import { useRouter } from "next/navigation";
import { Calculator, Flame, LogOut } from "lucide-react";

interface PortalNavbarProps {
  name: string;
  role: "STUDENT" | "TEACHER";
  classLabel?: string | null;
  streakCount?: number;
}

export function PortalNavbar({
  name,
  role,
  classLabel,
  streakCount,
}: PortalNavbarProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              Daily5 F.3 Math
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              {role === "TEACHER" ? "Teacher Dashboard" : "Student Portal"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4">
          {role === "STUDENT" && typeof streakCount === "number" && (
            <div className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>{streakCount}d streak</span>
            </div>
          )}

          <div className="hidden text-right sm:block">
            <div className="text-sm font-semibold text-slate-800">{name}</div>
            <div className="text-xs text-slate-500">
              {role === "TEACHER" ? "Admin / Teacher" : classLabel || "F.3 Student"}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
