import { NextResponse } from "next/server";
import Papa from "papaparse";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

interface ImportQuestionInput {
  topic?: string;
  difficulty?: string;
  type?: string;
  question?: string;
  prompt?: string;
  options?: string[] | string;
  correct_answer?: string;
  correctAnswer?: string;
  accepted_answers?: string[] | string;
  acceptedAnswers?: string[] | string;
  explanation?: string;
}

function normalizeListField(val?: string[] | string): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith("[")) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      // fall through to delimiter split
    }
  }
  return str
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function POST(request: Request) {
  const { error, status, user } = await requireRole("TEACHER");
  if (error || !user) {
    return NextResponse.json({ error }, { status });
  }

  try {
    const body = await request.json();
    const { format, content } = body as {
      format?: "json" | "csv";
      content?: string;
    };

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: "Please provide JSON or CSV content to import." },
        { status: 400 }
      );
    }

    let items: ImportQuestionInput[] = [];

    if (format === "csv") {
      const parsed = Papa.parse<ImportQuestionInput>(content.trim(), {
        header: true,
        skipEmptyLines: true,
      });
      items = parsed.data;
    } else {
      const parsed = JSON.parse(content.trim());
      items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.questions)
        ? parsed.questions
        : [];
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "No valid question records found." },
        { status: 400 }
      );
    }

    let importedCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < items.length; i++) {
      const row = items[i];
      const prompt = (row.prompt || row.question || "").trim();
      const correctAnswer = (row.correctAnswer || row.correct_answer || "").trim();
      const explanation = (row.explanation || "").trim();
      const topic = (row.topic || "General F.3 Math").trim();
      const difficultyRaw = (row.difficulty || "MEDIUM").trim().toUpperCase();
      const difficulty = ["EASY", "MEDIUM", "HARD"].includes(difficultyRaw)
        ? difficultyRaw
        : "MEDIUM";
      const options = normalizeListField(row.options);
      const typeRaw = (row.type || (options.length >= 2 ? "MC" : "SHORT"))
        .trim()
        .toUpperCase();
      const type = typeRaw === "SHORT" ? "SHORT" : "MC";
      const acceptedAnswers = normalizeListField(
        row.acceptedAnswers || row.accepted_answers
      );

      if (!prompt || !correctAnswer || !explanation) {
        errors.push(`Item #${i + 1}: missing prompt, correct_answer, or explanation`);
        continue;
      }
      if (type === "MC" && options.length < 2) {
        errors.push(`Item #${i + 1}: MC question requires at least 2 options (separate with | in CSV)`);
        continue;
      }

      await prisma.question.create({
        data: {
          topic,
          difficulty,
          type,
          prompt,
          optionsJson: type === "MC" ? JSON.stringify(options) : null,
          correctAnswer,
          acceptedAnswersJson:
            type === "SHORT" && acceptedAnswers.length > 0
              ? JSON.stringify(acceptedAnswers)
              : null,
          explanation,
          createdById: user.id,
        },
      });
      importedCount += 1;
    }

    return NextResponse.json({
      importedCount,
      errors,
    });
  } catch (err) {
    console.error("Bulk import questions error:", err);
    return NextResponse.json(
      { error: "Failed to parse or import questions. Please check your syntax." },
      { status: 400 }
    );
  }
}
