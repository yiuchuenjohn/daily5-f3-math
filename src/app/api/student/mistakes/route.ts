import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

function parseOptions(optionsJson: string | null): string[] {
  if (!optionsJson) return [];
  try {
    const parsed = JSON.parse(optionsJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  const { error, status, user } = await requireRole("STUDENT");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  const { searchParams } = new URL(request.url);
  const topicFilter = searchParams.get("topic") || "ALL";
  const statusFilter = searchParams.get("status") || "NEEDS_REVIEW";

  const allMistakes = await prisma.mistakeItem.findMany({
    where: { userId: user.id },
    include: { question: true },
    orderBy: { lastAttemptAt: "desc" },
  });

  const topics = Array.from(new Set(allMistakes.map((m) => m.question.topic))).sort();
  const needsReviewCount = allMistakes.filter(
    (m) => m.status === "NEEDS_REVIEW"
  ).length;
  const masteredCount = allMistakes.filter((m) => m.status === "MASTERED").length;

  const filtered = allMistakes.filter((m) => {
    const matchTopic = topicFilter === "ALL" || m.question.topic === topicFilter;
    const matchStatus = statusFilter === "ALL" || m.status === statusFilter;
    return matchTopic && matchStatus;
  });

  return NextResponse.json({
    topics,
    counts: {
      all: allMistakes.length,
      needsReview: needsReviewCount,
      mastered: masteredCount,
    },
    mistakes: filtered.map((m) => ({
      id: m.id,
      status: m.status,
      wrongCount: m.wrongCount,
      lastAttemptAt: m.lastAttemptAt,
      masteredAt: m.masteredAt,
      question: {
        id: m.question.id,
        topic: m.question.topic,
        difficulty: m.question.difficulty,
        type: m.question.type,
        prompt: m.question.prompt,
        options: parseOptions(m.question.optionsJson),
        correctAnswer: m.question.correctAnswer,
        explanation: m.question.explanation,
      },
    })),
  });
}
