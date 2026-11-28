import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const challenges = await prisma.dailyChallenge.findMany({
    orderBy: { dateKey: "desc" },
    take: 14,
    include: {
      items: {
        orderBy: { orderIndex: "asc" },
        include: {
          question: {
            select: {
              id: true,
              topic: true,
              difficulty: true,
              type: true,
              prompt: true,
            },
          },
        },
      },
      _count: {
        select: { submissions: true },
      },
    },
  });

  return NextResponse.json({ challenges });
}

interface DraftQuestionInput {
  topic: string;
  difficulty: string;
  type: "MC" | "SHORT";
  question: string;
  options?: string[];
  correct_answer: string;
  accepted_answers?: string[];
  explanation: string;
}

export async function POST(request: Request) {
  const { error, status, user } = await requireRole("TEACHER");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  try {
    const body = await request.json();
    const {
      dateKey,
      targetClass = "ALL",
      title,
      questionIds,
      draftQuestions,
    } = body as {
      dateKey?: string;
      targetClass?: string;
      title?: string;
      questionIds?: string[];
      draftQuestions?: DraftQuestionInput[];
    };

    if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return NextResponse.json(
        { error: "Valid dateKey (YYYY-MM-DD) is required." },
        { status: 400 }
      );
    }

    let finalQuestionIds: string[] = Array.isArray(questionIds)
      ? [...questionIds]
      : [];

    // If AI draft questions are passed directly, save them into the Question Bank first
    if (Array.isArray(draftQuestions) && draftQuestions.length > 0) {
      for (const dq of draftQuestions) {
        const normType = dq.type === "SHORT" ? "SHORT" : "MC";
        const normDiff = ["EASY", "MEDIUM", "HARD"].includes(
          (dq.difficulty || "").toUpperCase()
        )
          ? dq.difficulty.toUpperCase()
          : "MEDIUM";
        const created = await prisma.question.create({
          data: {
            topic: dq.topic.trim(),
            difficulty: normDiff,
            type: normType,
            prompt: dq.question.trim(),
            optionsJson:
              normType === "MC" && Array.isArray(dq.options)
                ? JSON.stringify(dq.options)
                : null,
            correctAnswer: dq.correct_answer.trim(),
            acceptedAnswersJson:
              normType === "SHORT" &&
              Array.isArray(dq.accepted_answers) &&
              dq.accepted_answers.length > 0
                ? JSON.stringify(dq.accepted_answers)
                : null,
            explanation: dq.explanation.trim(),
            createdById: user.id,
          },
        });
        finalQuestionIds.push(created.id);
      }
    }

    if (finalQuestionIds.length === 0) {
      return NextResponse.json(
        { error: "Select or provide at least 1 question (up to 5) to schedule." },
        { status: 400 }
      );
    }

    const cappedIds = finalQuestionIds.slice(0, 5);
    const normClass = (targetClass || "ALL").trim().toUpperCase() || "ALL";
    const challengeTitle =
      title?.trim() || `F.3 Math Daily 5 (${dateKey})`;

    const existing = await prisma.dailyChallenge.findUnique({
      where: {
        dateKey_targetClass: {
          dateKey,
          targetClass: normClass,
        },
      },
    });

    if (existing) {
      if (await prisma.submission.count({ where: { challengeId: existing.id } })) {
        return NextResponse.json({ error: "Cannot replace a challenge with existing submissions." }, { status: 409 });
      }
      await prisma.dailyChallengeItem.deleteMany({
        where: { challengeId: existing.id },
      });
      const updated = await prisma.dailyChallenge.update({
        where: { id: existing.id },
        data: {
          title: challengeTitle,
          items: {
            create: cappedIds.map((qid, idx) => ({
              questionId: qid,
              orderIndex: idx + 1,
            })),
          },
        },
        include: { items: true },
      });
      return NextResponse.json({ challenge: updated, replaced: true });
    }

    const created = await prisma.dailyChallenge.create({
      data: {
        dateKey,
        targetClass: normClass,
        title: challengeTitle,
        items: {
          create: cappedIds.map((qid, idx) => ({
            questionId: qid,
            orderIndex: idx + 1,
          })),
        },
      },
      include: { items: true },
    });

    return NextResponse.json({ challenge: created, replaced: false }, { status: 201 });
  } catch (err) {
    console.error("Schedule daily challenge error:", err);
    return NextResponse.json(
      { error: "Failed to schedule Daily Challenge." },
      { status: 500 }
    );
  }
}
