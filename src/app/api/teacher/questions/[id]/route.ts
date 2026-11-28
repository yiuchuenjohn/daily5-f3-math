import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;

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

    const cleanAccepted =
      normType === "SHORT" && Array.isArray(acceptedAnswers)
        ? acceptedAnswers.map((a) => String(a).trim()).filter(Boolean)
        : [];

    const updated = await prisma.question.update({
      where: { id },
      data: {
        topic: topic?.trim(),
        difficulty: normDiff,
        type: normType,
        prompt: prompt?.trim(),
        optionsJson: normType === "MC" ? JSON.stringify(cleanOptions) : null,
        correctAnswer: correctAnswer?.trim(),
        acceptedAnswersJson:
          normType === "SHORT" && cleanAccepted.length > 0
            ? JSON.stringify(cleanAccepted)
            : null,
        explanation: explanation?.trim(),
      },
    });

    return NextResponse.json({ question: updated });
  } catch (err) {
    console.error("Update question error:", err);
    return NextResponse.json(
      { error: "Failed to update question." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const { id } = await context.params;
  try {
    await prisma.question.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete question error:", err);
    return NextResponse.json(
      { error: "Question not found or could not be deleted." },
      { status: 404 }
    );
  }
}
