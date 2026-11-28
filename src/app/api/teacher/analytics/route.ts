import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const [attempts, students] = await Promise.all([
    prisma.attempt.findMany({
      include: {
        question: {
          select: {
            id: true,
            topic: true,
            difficulty: true,
            type: true,
            prompt: true,
            correctAnswer: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: [{ className: "asc" }, { classNo: "asc" }],
      select: {
        id: true,
        name: true,
        className: true,
        classNo: true,
        streakCount: true,
        _count: {
          select: {
            attempts: true,
            submissions: true,
          },
        },
      },
    }),
  ]);

  // Topic Mastery Aggregation
  const topicMap = new Map<
    string,
    { topic: string; total: number; correct: number }
  >();

  // High-Frequency Mistakes Aggregation
  const questionMap = new Map<
    string,
    {
      questionId: string;
      topic: string;
      difficulty: string;
      prompt: string;
      correctAnswer: string;
      totalAttempts: number;
      wrongCount: number;
    }
  >();

  // Per-student accuracy quick map
  const studentAccMap = new Map<string, { total: number; correct: number }>();

  for (const a of attempts) {
    const t = a.question.topic;
    if (!topicMap.has(t)) {
      topicMap.set(t, { topic: t, total: 0, correct: 0 });
    }
    const tRow = topicMap.get(t)!;
    tRow.total += 1;
    if (a.isCorrect) tRow.correct += 1;

    if (!questionMap.has(a.questionId)) {
      questionMap.set(a.questionId, {
        questionId: a.questionId,
        topic: a.question.topic,
        difficulty: a.question.difficulty,
        prompt: a.question.prompt,
        correctAnswer: a.question.correctAnswer,
        totalAttempts: 0,
        wrongCount: 0,
      });
    }
    const qRow = questionMap.get(a.questionId)!;
    qRow.totalAttempts += 1;
    if (!a.isCorrect) qRow.wrongCount += 1;

    if (!studentAccMap.has(a.userId)) {
      studentAccMap.set(a.userId, { total: 0, correct: 0 });
    }
    const sRow = studentAccMap.get(a.userId)!;
    sRow.total += 1;
    if (a.isCorrect) sRow.correct += 1;
  }

  const topicMastery = Array.from(topicMap.values())
    .map((t) => ({
      topic: t.topic,
      totalAttempts: t.total,
      accuracyPct: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct);

  const frequentMistakes = Array.from(questionMap.values())
    .filter((q) => q.wrongCount > 0)
    .map((q) => ({
      ...q,
      errorRatePct: Math.round((q.wrongCount / q.totalAttempts) * 100),
    }))
    .sort((a, b) => b.wrongCount - a.wrongCount || b.errorRatePct - a.errorRatePct)
    .slice(0, 10);

  const studentDirectory = students.map((s) => {
    const acc = studentAccMap.get(s.id);
    return {
      id: s.id,
      name: s.name,
      className: s.className || "-",
      classNo: s.classNo || "-",
      streakCount: s.streakCount,
      submissionsCount: s._count.submissions,
      totalAttempts: acc?.total ?? 0,
      accuracyPct:
        acc && acc.total > 0 ? Math.round((acc.correct / acc.total) * 100) : null,
    };
  });

  return NextResponse.json({
    topicMastery,
    frequentMistakes,
    studentDirectory,
  });
}
