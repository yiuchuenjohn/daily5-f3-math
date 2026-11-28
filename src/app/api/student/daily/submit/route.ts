import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { getHktDateKey } from "@/lib/hkt";
import { gradeAnswer } from "@/lib/grading";

export async function POST(request: Request) {
  const { error, status, user } = await requireRole("STUDENT");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  try {
    const body = await request.json();
    const { challengeId, answers } = body as {
      challengeId?: string;
      answers?: Record<string, string>;
    };

    if (!challengeId || !answers || typeof answers !== "object") {
      return NextResponse.json(
        { error: "Missing challengeId or answers." },
        { status: 400 }
      );
    }

    const challenge = await prisma.dailyChallenge.findUnique({
      where: { id: challengeId },
      include: {
        items: {
          orderBy: { orderIndex: "asc" },
          include: { question: true },
        },
      },
    });

    if (!challenge || challenge.dateKey !== getHktDateKey(0) || (challenge.targetClass !== "ALL" && challenge.targetClass !== user.className)) {
      return NextResponse.json(
        { error: "Daily challenge not found." },
        { status: 404 }
      );
    }

    const existing = await prisma.submission.findUnique({
      where: {
        userId_challengeId: {
          userId: user.id,
          challengeId: challenge.id,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You have already submitted this Daily Challenge." },
        { status: 409 }
      );
    }

    let score = 0;
    const gradedRows = challenge.items.map((item) => {
      const q = item.question;
      const userAnswer = String(answers[q.id] ?? "").trim();
      const isCorrect = gradeAnswer(
        q.type,
        userAnswer,
        q.correctAnswer,
        q.acceptedAnswersJson
      );
      if (isCorrect) score += 1;
      return {
        question: q,
        orderIndex: item.orderIndex,
        userAnswer,
        isCorrect,
      };
    });

    const total = challenge.items.length;

    // Create submission & attempts
    const submission = await prisma.submission.create({
      data: {
        userId: user.id,
        challengeId: challenge.id,
        score,
        total,
        attempts: {
          create: gradedRows.map((row) => ({
            userId: user.id,
            questionId: row.question.id,
            userAnswer: row.userAnswer,
            isCorrect: row.isCorrect,
          })),
        },
      },
    });

    // Record wrong answers into personal Mistake Book
    for (const row of gradedRows) {
      if (!row.isCorrect) {
        await prisma.mistakeItem.upsert({
          where: {
            userId_questionId: {
              userId: user.id,
              questionId: row.question.id,
            },
          },
          create: {
            userId: user.id,
            questionId: row.question.id,
            status: "NEEDS_REVIEW",
            wrongCount: 1,
            lastAttemptAt: new Date(),
          },
          update: {
            status: "NEEDS_REVIEW",
            wrongCount: { increment: 1 },
            lastAttemptAt: new Date(),
            masteredAt: null,
          },
        });
      }
    }

    // Update student streak based on HKT dates
    const todayKey = getHktDateKey(0);
    const yesterdayKey = getHktDateKey(-1);
    let newStreak = user.streakCount;
    if (user.lastCompletedDate === yesterdayKey) {
      newStreak = user.streakCount + 1;
    } else if (user.lastCompletedDate !== todayKey) {
      newStreak = 1;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        streakCount: newStreak,
        lastCompletedDate: todayKey,
      },
    });

    const pendingMistakesCount = await prisma.mistakeItem.count({
      where: { userId: user.id, status: "NEEDS_REVIEW" },
    });

    return NextResponse.json({
      submission: {
        id: submission.id,
        score,
        total,
        completedAt: submission.completedAt,
      },
      streakCount: newStreak,
      pendingMistakesCount,
      results: gradedRows.map((row) => ({
        questionId: row.question.id,
        orderIndex: row.orderIndex,
        userAnswer: row.userAnswer,
        isCorrect: row.isCorrect,
        correctAnswer: row.question.correctAnswer,
        explanation: row.question.explanation,
      })),
    });
  } catch (err) {
    console.error("Submit daily error:", err);
    return NextResponse.json(
      { error: "Failed to submit your answers." },
      { status: 500 }
    );
  }
}
