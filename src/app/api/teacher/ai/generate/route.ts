import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { requireRole } from "@/lib/auth";

export interface GeneratedMathQuestion {
  question: string;
  options: string[];
  correct_answer: string;
  accepted_answers: string[];
  explanation: string;
  topic: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  type: "MC" | "SHORT";
}

export async function POST(request: Request) {
  // Strict Teacher RBAC check before touching server-side GEMINI_API_KEY
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your-gemini-api-key-here") {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Add it to your .env file (or Vercel Environment Variables) and restart.",
      },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const {
      topic = "Trigonometry",
      difficulty = "MEDIUM",
      type = "MC",
      count = 3,
      extraInstruction = "",
      avoidPrompt = "",
    } = body as {
      topic?: string;
      difficulty?: "EASY" | "MEDIUM" | "HARD";
      type?: "MC" | "SHORT";
      count?: number;
      extraInstruction?: string;
      avoidPrompt?: string;
    };

    const safeCount = Math.max(1, Math.min(10, Number(count) || 3));
    const normType = type === "SHORT" ? "SHORT" : "MC";
    const normDiff = ["EASY", "MEDIUM", "HARD"].includes(difficulty)
      ? difficulty
      : "MEDIUM";

    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    const systemPrompt = [
      "You are an experienced Hong Kong secondary school Mathematics teacher writing Form 3 (F.3) EMI practice questions aligned with the Hong Kong EDB Junior Secondary Mathematics curriculum.",
      "Rules:",
      "1. Write exclusively in clear, formal British English suitable for Hong Kong EMI students.",
      "2. Format all mathematical expressions using KaTeX-compatible LaTeX: inline math with $...$ and display equations with $$...$$.",
      "3. Double-check every arithmetic and algebraic step before outputting so the final answer is 100% mathematically accurate.",
      "4. For MC questions: provide exactly 4 distinct options (with plausible misconception-based distractors) and ensure `correct_answer` matches one of the strings in `options` verbatim.",
      "5. For SHORT questions: set `options` to an empty array `[]`, make `correct_answer` clean and easy to type (e.g. `-1/2`, `x >= -3`, `48`, `(x-2)(x-3)`), and provide equivalent forms in `accepted_answers`.",
      "6. Provide a clear step-by-step `explanation` using Markdown and LaTeX.",
    ].join("\n");

    const userPrompt = [
      `Generate ${safeCount} Hong Kong Form 3 Mathematics ${
        normType === "MC" ? "Multiple Choice (MC)" : "Short Answer (SHORT)"
      } question(s).`,
      `Topic: ${topic}`,
      `Difficulty: ${normDiff}`,
      extraInstruction.trim()
        ? `Additional teacher requirements: ${extraInstruction.trim()}`
        : "",
      avoidPrompt.trim()
        ? `Do NOT repeat or closely resemble this previous question: ${avoidPrompt.trim()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: {
                    type: Type.STRING,
                    description:
                      "Full question prompt in English with KaTeX-compatible LaTeX ($...$ / $$...$$).",
                  },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description:
                      "Exactly 4 options for MC questions, or empty array [] for SHORT questions.",
                  },
                  correct_answer: {
                    type: Type.STRING,
                    description:
                      "Exact string matching one option for MC, or canonical answer for SHORT.",
                  },
                  accepted_answers: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description:
                      "Equivalent accepted answers for SHORT questions (e.g. ['1/2', '0.5']), or [] for MC.",
                  },
                  explanation: {
                    type: Type.STRING,
                    description:
                      "Clear step-by-step solution in Markdown and LaTeX.",
                  },
                  topic: {
                    type: Type.STRING,
                    description: "F.3 Math topic name.",
                  },
                  difficulty: {
                    type: Type.STRING,
                    enum: ["EASY", "MEDIUM", "HARD"],
                  },
                  type: {
                    type: Type.STRING,
                    enum: ["MC", "SHORT"],
                  },
                },
                required: [
                  "question",
                  "options",
                  "correct_answer",
                  "accepted_answers",
                  "explanation",
                  "topic",
                  "difficulty",
                  "type",
                ],
              },
            },
          },
          required: ["questions"],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini API returned an empty response." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as {
      questions?: GeneratedMathQuestion[];
    };

    const questions = (parsed.questions || []).map((q) => ({
      question: q.question,
      options: normType === "MC" ? q.options || [] : [],
      correct_answer: q.correct_answer,
      accepted_answers: normType === "SHORT" ? q.accepted_answers || [] : [],
      explanation: q.explanation,
      topic: q.topic || topic,
      difficulty: q.difficulty || normDiff,
      type: normType,
    }));

    return NextResponse.json({ questions });
  } catch (err) {
    console.error("AI generate error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `AI generation failed: ${err.message}`
            : "AI generation failed.",
      },
      { status: 500 }
    );
  }
}
