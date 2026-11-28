import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  const student = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      role: true,
      name: true,
      email: true,
      className: true,
      classNo: true,
      streakCount: true,
      lastCompletedDate: true,
    },
  });

  if (!student || student.role !== "STUDENT") {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  const [submissions, attempts, mistakes] = await Promise.all([
    prisma.submission.findMany({
      where: { userId: student.id },
      include: { challenge: { select: { dateKey: true, title: true } } },
      orderBy: { completedAt: "asc" },
    }),
    prisma.attempt.findMany({
      where: { userId: student.id },
      include: {
        question: {
          select: {
            id: true,
            topic: true,
            difficulty: true,
            prompt: true,
            correctAnswer: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.mistakeItem.findMany({
      where: { userId: student.id },
      select: { status: true },
    }),
  ]);

  const topicMap = new Map<string, { total: number; correct: number }>();
  let totalCorrect = 0;
  for (const a of attempts) {
    if (a.isCorrect) totalCorrect += 1;
    const t = a.question.topic;
    if (!topicMap.has(t)) topicMap.set(t, { total: 0, correct: 0 });
    const row = topicMap.get(t)!;
    row.total += 1;
    if (a.isCorrect) row.correct += 1;
  }

  const topicBreakdown = Array.from(topicMap.entries())
    .map(([topic, stats]) => ({
      topic,
      total: stats.total,
      accuracyPct: Math.round((stats.correct / stats.total) * 100),
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct);

  const progressTrend = submissions.map((sub) => ({
    dateKey: sub.challenge.dateKey,
    score: sub.score,
    total: sub.total,
    scorePct: sub.total > 0 ? Math.round((sub.score / sub.total) * 100) : 0,
  }));

  return NextResponse.json({
    student,
    summary: {
      totalAttempts: attempts.length,
      overallAccuracyPct:
        attempts.length > 0
          ? Math.round((totalCorrect / attempts.length) * 100)
          : null,
      submissionsCount: submissions.length,
      pendingMistakes: mistakes.filter((m) => m.status === "NEEDS_REVIEW").length,
      masteredMistakes: mistakes.filter((m) => m.status === "MASTERED").length,
    },
    topicBreakdown,
    progressTrend,
    recentAttempts: attempts.map((a) => ({
      id: a.id,
      createdAt: a.createdAt,
      topic: a.question.topic,
      difficulty: a.question.difficulty,
      prompt: a.question.prompt,
      userAnswer: a.userAnswer,
      correctAnswer: a.question.correctAnswer,
      isCorrect: a.isCorrect,
    })),
  });
}
