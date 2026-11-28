import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getHktDateKey, formatHktDisplayDate } from "@/lib/hkt";

function parseOptions(optionsJson: string | null): string[] {
  if (!optionsJson) return [];
  try {
    const parsed = JSON.parse(optionsJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function GET() {
  const { error, status, user } = await requireRole("STUDENT");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  const todayKey = getHktDateKey(0);

  // Look for class-specific challenge first, then "ALL"
  let challenge = user.className
    ? await prisma.dailyChallenge.findUnique({
        where: {
          dateKey_targetClass: {
            dateKey: todayKey,
            targetClass: user.className,
          },
        },
        include: {
          items: {
            orderBy: { orderIndex: "asc" },
            include: { question: true },
          },
        },
      })
    : null;

  if (!challenge) {
    challenge = await prisma.dailyChallenge.findUnique({
      where: {
        dateKey_targetClass: {
          dateKey: todayKey,
          targetClass: "ALL",
        },
      },
      include: {
        items: {
          orderBy: { orderIndex: "asc" },
          include: { question: true },
        },
      },
    });
  }

  // Auto-generate today's 5-question challenge at 00:00 HKT if teacher hasn't scheduled one yet
  if (!challenge) {
    const allQuestions = await prisma.question.findMany({
      orderBy: { createdAt: "asc" },
    });

    if (allQuestions.length > 0) {
      // Deterministic daily rotation based on dateKey hash
      const seedNum = todayKey
        .split("-")
        .reduce((acc, part) => acc * 31 + Number(part), 7);
      const selected: typeof allQuestions = [];
      const count = Math.min(5, allQuestions.length);
      for (let i = 0; i < count; i++) {
        selected.push(allQuestions[(seedNum + i) % allQuestions.length]);
      }
      // Deduplicate in case pool is tiny
      const uniqueSelected = Array.from(
        new Map(selected.map((q) => [q.id, q])).values()
      );

      challenge = await prisma.dailyChallenge.create({
        data: {
          dateKey: todayKey,
          title: `F.3 Math Daily 5 (${todayKey})`,
          targetClass: "ALL",
          items: {
            create: uniqueSelected.map((q, idx) => ({
              questionId: q.id,
              orderIndex: idx + 1,
            })),
          },
        },
        include: {
          items: {
            orderBy: { orderIndex: "asc" },
            include: { question: true },
          },
        },
      });
    }
  }

  const pendingMistakesCount = await prisma.mistakeItem.count({
    where: { userId: user.id, status: "NEEDS_REVIEW" },
  });

  if (!challenge) {
    return NextResponse.json({
      dateKey: todayKey,
      displayDate: formatHktDisplayDate(todayKey),
      streakCount: user.streakCount,
      completedToday: false,
      pendingMistakesCount,
      challenge: null,
      submission: null,
    });
  }

  const submission = await prisma.submission.findUnique({
    where: {
      userId_challengeId: {
        userId: user.id,
        challengeId: challenge.id,
      },
    },
    include: {
      attempts: true,
    },
  });

  const attemptByQuestion = new Map(
    (submission?.attempts ?? []).map((a) => [a.questionId, a])
  );

  const questions = challenge.items.map((item) => {
    const q = item.question;
    const attempt = attemptByQuestion.get(q.id);
    return {
      id: q.id,
      orderIndex: item.orderIndex,
      topic: q.topic,
      difficulty: q.difficulty,
      type: q.type,
      prompt: q.prompt,
      options: parseOptions(q.optionsJson),
      // Only reveal solution after student submits today's challenge
      ...(submission
        ? {
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            userAnswer: attempt?.userAnswer ?? "",
            isCorrect: attempt?.isCorrect ?? false,
          }
        : {}),
    };
  });

  return NextResponse.json({
    dateKey: todayKey,
    displayDate: formatHktDisplayDate(todayKey),
    streakCount: user.streakCount,
    completedToday: Boolean(submission),
    pendingMistakesCount,
    challenge: {
      id: challenge.id,
      dateKey: challenge.dateKey,
      title: challenge.title,
      questions,
    },
    submission: submission
      ? {
          id: submission.id,
          score: submission.score,
          total: submission.total,
          completedAt: submission.completedAt,
        }
      : null,
  });
}
