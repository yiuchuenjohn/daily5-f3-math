"use client";

import { useState } from "react";
import {
  BarChart3,
  BookMarked,
  LayoutDashboard,
  Sparkles,
} from "lucide-react";
import { PortalNavbar } from "@/components/PortalNavbar";
import { OverviewAndAnalyticsTab } from "@/components/teacher/OverviewAndAnalyticsTab";
import { QuestionBankTab } from "@/components/teacher/QuestionBankTab";
import { AiGeneratorTab } from "@/components/teacher/AiGeneratorTab";

type TeacherTab = "overview" | "analytics" | "questions" | "ai";

export function TeacherDashboardClient({
  teacherName,
}: {
  teacherName: string;
}) {
  const [activeTab, setActiveTab] = useState<TeacherTab>("overview");

  const tabs: Array<{
    id: TeacherTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
    { id: "questions", label: "Question Bank", icon: BookMarked },
    { id: "ai", label: "AI Generator", icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <PortalNavbar name={teacherName} role="TEACHER" />

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {/* Desktop-first Tab Bar */}
        <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === "overview" && (
          <OverviewAndAnalyticsTab mode="overview" />
        )}
        {activeTab === "analytics" && (
          <OverviewAndAnalyticsTab mode="analytics" />
        )}
        {activeTab === "questions" && <QuestionBankTab />}
        {activeTab === "ai" && <AiGeneratorTab />}
      </main>
    </div>
  );
}
