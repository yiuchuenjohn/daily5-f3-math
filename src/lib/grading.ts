/**
 * Math-friendly answer normalization & grading utility.
 * Supports MC exact match and SHORT question normalization:
 * - Trims whitespace and normalizes unicode minus / inequality symbols
 * - Compares against canonical answer and optional acceptedAnswersJson list
 * - Evaluates simple numeric fractions (e.g. "-1/2" === "-0.5")
 */

function normalizeMathString(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\u2212/g, "-") // unicode minus
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/^\$+|\$+$/g, "") // strip outer LaTeX $ delimiters if typed
    .replace(/\s+/g, "");
}

function parseSimpleNumber(expr: string): number | null {
  const cleaned = expr.replace(/^\$/, "").trim();
  if (/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
    return Number(cleaned);
  }
  const fracMatch = cleaned.match(/^([+-]?\d+)\/([+-]?\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den !== 0) return num / den;
  }
  return null;
}

export function gradeAnswer(
  type: string,
  userAnswer: string,
  correctAnswer: string,
  acceptedAnswersJson?: string | null
): boolean {
  if (!userAnswer || !userAnswer.trim()) return false;

  if (type === "MC") {
    return userAnswer.trim() === correctAnswer.trim();
  }

  const normalizedUser = normalizeMathString(userAnswer);
  const candidates: string[] = [correctAnswer];

  if (acceptedAnswersJson) {
    try {
      const parsed = JSON.parse(acceptedAnswersJson);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === "string") candidates.push(item);
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const userNumeric = parseSimpleNumber(normalizedUser);

  for (const candidate of candidates) {
    const normCand = normalizeMathString(candidate);
    if (normalizedUser === normCand) return true;

    if (userNumeric !== null) {
      const candNumeric = parseSimpleNumber(normCand);
      if (candNumeric !== null && Math.abs(userNumeric - candNumeric) < 1e-6) {
        return true;
      }
    }
  }

  return false;
}
