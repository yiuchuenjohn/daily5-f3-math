import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { gradeAnswer } from "@/lib/grading";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, status, user } = await requireRole("STUDENT");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  const mistake = await prisma.mistakeItem.findUnique({
    where: { id },
    include: { question: true },
  });

  if (!mistake || mistake.userId !== user.id) {
    return NextResponse.json(
      { error: "Mistake item not found." },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const { userAnswer } = body as { userAnswer?: string };

    if (!userAnswer || !userAnswer.trim()) {
      return NextResponse.json(
        { error: "Please enter or select an answer." },
        { status: 400 }
      );
    }

    const q = mistake.question;
    const isCorrect = gradeAnswer(
      q.type,
      userAnswer,
      q.correctAnswer,
      q.acceptedAnswersJson
    );

    await prisma.attempt.create({
      data: {
        userId: user.id,
        questionId: q.id,
        userAnswer: userAnswer.trim(),
        isCorrect,
      },
    });

    await prisma.mistakeItem.update({
      where: { id: mistake.id },
      data: {
        lastAttemptAt: new Date(),
        ...(isCorrect
          ? {}
          : { wrongCount: { increment: 1 }, status: "NEEDS_REVIEW" }),
      },
    });

    return NextResponse.json({
      isCorrect,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
    });
  } catch (err) {
    console.error("Retry mistake error:", err);
    return NextResponse.json(
      { error: "Failed to check your answer." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, status, user } = await requireRole("STUDENT");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  const mistake = await prisma.mistakeItem.findUnique({ where: { id } });

  if (!mistake || mistake.userId !== user.id) {
    return NextResponse.json(
      { error: "Mistake item not found." },
      { status: 404 }
    );
  }

  const body = await request.json();
  const nextStatus = body.status === "MASTERED" ? "MASTERED" : "NEEDS_REVIEW";

  const updated = await prisma.mistakeItem.update({
    where: { id: mistake.id },
    data: {
      status: nextStatus,
      masteredAt: nextStatus === "MASTERED" ? new Date() : null,
    },
  });

  return NextResponse.json({ mistake: updated });
}
