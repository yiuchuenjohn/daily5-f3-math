import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getHktDateKey, formatHktDisplayDate } from "@/lib/hkt";

export async function GET() {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const todayKey = getHktDateKey(0);

  const [students, todayChallenges, totalQuestions] = await Promise.all([
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: [{ className: "asc" }, { classNo: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        className: true,
        classNo: true,
        streakCount: true,
        lastCompletedDate: true,
      },
    }),
    prisma.dailyChallenge.findMany({
      where: { dateKey: todayKey },
      include: {
        submissions: true,
      },
    }),
    prisma.question.count(),
  ]);

  const submissionByUserId = new Map<
    string,
    { score: number; total: number; completedAt: Date }
  >();
  for (const ch of todayChallenges) {
    for (const sub of ch.submissions) {
      submissionByUserId.set(sub.userId, {
        score: sub.score,
        total: sub.total,
        completedAt: sub.completedAt,
      });
    }
  }

  // Group by class
  const classMap = new Map<
    string,
    {
      className: string;
      totalStudents: number;
      completedCount: number;
      scoreSum: number;
      totalPossibleSum: number;
    }
  >();

  const notCompletedStudents: Array<{
    id: string;
    name: string;
    className: string;
    classNo: string;
    streakCount: number;
  }> = [];

  for (const s of students) {
    const cls = s.className || "Unassigned";
    if (!classMap.has(cls)) {
      classMap.set(cls, {
        className: cls,
        totalStudents: 0,
        completedCount: 0,
        scoreSum: 0,
        totalPossibleSum: 0,
      });
    }
    const entry = classMap.get(cls)!;
    entry.totalStudents += 1;

    const sub = submissionByUserId.get(s.id);
    if (sub) {
      entry.completedCount += 1;
      entry.scoreSum += sub.score;
      entry.totalPossibleSum += sub.total;
    } else {
      notCompletedStudents.push({
        id: s.id,
        name: s.name,
        className: cls,
        classNo: s.classNo || "-",
        streakCount: s.streakCount,
      });
    }
  }

  const classStats = Array.from(classMap.values()).map((c) => ({
    className: c.className,
    totalStudents: c.totalStudents,
    completedCount: c.completedCount,
    completionRate:
      c.totalStudents > 0
        ? Math.round((c.completedCount / c.totalStudents) * 100)
        : 0,
    avgScorePct:
      c.totalPossibleSum > 0
        ? Math.round((c.scoreSum / c.totalPossibleSum) * 100)
        : null,
  }));

  const totalStudents = students.length;
  const totalCompleted = submissionByUserId.size;
  const overallCompletionRate =
    totalStudents > 0 ? Math.round((totalCompleted / totalStudents) * 100) : 0;

  let overallScoreSum = 0;
  let overallTotalSum = 0;
  for (const sub of submissionByUserId.values()) {
    overallScoreSum += sub.score;
    overallTotalSum += sub.total;
  }
  const overallAvgScorePct =
    overallTotalSum > 0
      ? Math.round((overallScoreSum / overallTotalSum) * 100)
      : null;

  return NextResponse.json({
    dateKey: todayKey,
    displayDate: formatHktDisplayDate(todayKey),
    summary: {
      totalStudents,
      totalCompletedToday: totalCompleted,
      overallCompletionRate,
      overallAvgScorePct,
      totalQuestions,
    },
    classStats,
    notCompletedStudents,
  });
}
