import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

function parseJsonArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { searchParams } = new URL(request.url);
  const topic = searchParams.get("topic") || "ALL";
  const difficulty = searchParams.get("difficulty") || "ALL";
  const search = (searchParams.get("q") || "").trim().toLowerCase();

  const all = await prisma.question.findMany({
    orderBy: { createdAt: "desc" },
  });

  const topics = Array.from(new Set(all.map((q) => q.topic))).sort();

  const filtered = all.filter((q) => {
    const okTopic = topic === "ALL" || q.topic === topic;
    const okDiff = difficulty === "ALL" || q.difficulty === difficulty;
    const okSearch =
      !search ||
      q.prompt.toLowerCase().includes(search) ||
      q.topic.toLowerCase().includes(search);
    return okTopic && okDiff && okSearch;
  });

  return NextResponse.json({
    topics,
    questions: filtered.map((q) => ({
      id: q.id,
      topic: q.topic,
      difficulty: q.difficulty,
      type: q.type,
      prompt: q.prompt,
      options: parseJsonArray(q.optionsJson),
      correctAnswer: q.correctAnswer,
      acceptedAnswers: parseJsonArray(q.acceptedAnswersJson),
      explanation: q.explanation,
      createdAt: q.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  const { error, status, user } = await requireRole("TEACHER");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  try {
    const body = await request.json();
    const {
      topic,
      difficulty,
      type,
      prompt,
      options,
      correctAnswer,
      acceptedAnswers,
      explanation,
    } = body as {
      topic?: string;
      difficulty?: string;
      type?: string;
      prompt?: string;
      options?: string[];
      correctAnswer?: string;
      acceptedAnswers?: string[];
      explanation?: string;
    };

    if (!topic?.trim() || !prompt?.trim() || !correctAnswer?.trim() || !explanation?.trim()) {
      return NextResponse.json(
        { error: "Topic, question prompt, correct answer, and explanation are required." },
        { status: 400 }
      );
    }

    const normType = type === "SHORT" ? "SHORT" : "MC";
    const normDiff = ["EASY", "MEDIUM", "HARD"].includes(
      (difficulty || "").toUpperCase()
    )
      ? (difficulty || "MEDIUM").toUpperCase()
      : "MEDIUM";

    const cleanOptions =
      normType === "MC" && Array.isArray(options)
        ? options.map((o) => String(o).trim()).filter(Boolean)
        : [];

    if (normType === "MC" && cleanOptions.length < 2) {
      return NextResponse.json(
        { error: "MC questions must include at least 2 options." },
        { status: 400 }
      );
    }

    const cleanAccepted =
      normType === "SHORT" && Array.isArray(acceptedAnswers)
        ? acceptedAnswers.map((a) => String(a).trim()).filter(Boolean)
        : [];

    const created = await prisma.question.create({
      data: {
        topic: topic.trim(),
        difficulty: normDiff,
        type: normType,
        prompt: prompt.trim(),
        optionsJson: normType === "MC" ? JSON.stringify(cleanOptions) : null,
        correctAnswer: correctAnswer.trim(),
        acceptedAnswersJson:
          normType === "SHORT" && cleanAccepted.length > 0
            ? JSON.stringify(cleanAccepted)
            : null,
        explanation: explanation.trim(),
        createdById: user.id,
      },
    });

    return NextResponse.json({ question: created }, { status: 201 });
  } catch (err) {
    console.error("Create question error:", err);
    return NextResponse.json(
      { error: "Failed to create question." },
      { status: 500 }
    );
  }
}
