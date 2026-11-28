import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function getHktDateKey(offsetDays = 0): string {
  const now = new Date();
  now.setUTCDate(now.getUTCDate() + offsetDays);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

async function main() {
  if (process.env.NODE_ENV === "production" || !process.env.DATABASE_URL?.startsWith("file:")) {
    throw new Error("Demo seed is restricted to local SQLite development databases.");
  }
  console.log("Seeding Daily5 F.3 Math Portal database...");

  // Clear existing data in dependency order for idempotent re-seeding
  await prisma.mistakeItem.deleteMany();
  await prisma.attempt.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.dailyChallengeItem.deleteMany();
  await prisma.dailyChallenge.deleteMany();
  await prisma.question.deleteMany();
  await prisma.user.deleteMany();

  const teacherHash = await bcrypt.hash("Teacher123!", 10);
  const studentHash = await bcrypt.hash("Student123!", 10);

  const todayKey = getHktDateKey(0);
  const yesterdayKey = getHktDateKey(-1);

  // 1 Teacher + 3 F.3 Students
  const teacher = await prisma.user.create({
    data: {
      role: "TEACHER",
      name: "Ms. Wong",
      email: "teacher@daily5math.edu.hk",
      passwordHash: teacherHash,
    },
  });

  const student1 = await prisma.user.create({
    data: {
      role: "STUDENT",
      name: "Chan Tai Man",
      email: "3a01@daily5math.edu.hk",
      className: "3A",
      classNo: "01",
      passwordHash: studentHash,
      streakCount: 3,
      lastCompletedDate: yesterdayKey,
    },
  });

  const student2 = await prisma.user.create({
    data: {
      role: "STUDENT",
      name: "Lee Siu Ling",
      email: "3a02@daily5math.edu.hk",
      className: "3A",
      classNo: "02",
      passwordHash: studentHash,
      streakCount: 1,
      lastCompletedDate: todayKey,
    },
  });

  await prisma.user.create({
    data: {
      role: "STUDENT",
      name: "Cheung Ho Yin",
      email: "3b05@daily5math.edu.hk",
      className: "3B",
      classNo: "05",
      passwordHash: studentHash,
      streakCount: 0,
      lastCompletedDate: null,
    },
  });

  // 12 English HK F.3 Math Questions with LaTeX
  const questionData = [
    {
      topic: "Laws of Indices",
      difficulty: "EASY",
      type: "MC",
      prompt: "Simplify $\\dfrac{(2x^3)^2}{4x^4}$ and express your answer with positive indices.",
      optionsJson: JSON.stringify(["$x^2$", "$2x^2$", "$x^5$", "$4x^2$"]),
      correctAnswer: "$x^2$",
      acceptedAnswersJson: null,
      explanation:
        "First expand the numerator: $(2x^3)^2 = 2^2 x^{3 \\times 2} = 4x^6$.\n\nThen divide by $4x^4$:\n$$\\frac{4x^6}{4x^4} = x^{6-4} = x^2$$",
    },
    {
      topic: "Factorization",
      difficulty: "EASY",
      type: "MC",
      prompt: "Factorize $9x^2 - 16y^2$ completely.",
      optionsJson: JSON.stringify([
        "$(3x - 4y)(3x + 4y)$",
        "$(3x - 4y)^2$",
        "$(9x - 16y)(x + y)$",
        "$(3x + 4y)^2$",
      ]),
      correctAnswer: "$(3x - 4y)(3x + 4y)$",
      acceptedAnswersJson: null,
      explanation:
        "Use the difference of two squares identity $a^2 - b^2 = (a - b)(a + b)$ with $a = 3x$ and $b = 4y$:\n$$9x^2 - 16y^2 = (3x)^2 - (4y)^2 = (3x - 4y)(3x + 4y)$$",
    },
    {
      topic: "Factorization",
      difficulty: "MEDIUM",
      type: "SHORT",
      prompt: "Factorize $x^2 - 5x + 6$. Write your answer in the form `(x-a)(x-b)`.",
      optionsJson: null,
      correctAnswer: "(x-2)(x-3)",
      acceptedAnswersJson: JSON.stringify(["(x-2)(x-3)", "(x-3)(x-2)"]),
      explanation:
        "Find two numbers whose product is $+6$ and whose sum is $-5$. The numbers are $-2$ and $-3$:\n$$x^2 - 5x + 6 = (x - 2)(x - 3)$$",
    },
    {
      topic: "Linear Inequalities",
      difficulty: "EASY",
      type: "MC",
      prompt: "Solve the inequality $3x - 7 > 5$.",
      optionsJson: JSON.stringify(["$x > 4$", "$x < 4$", "$x > -4$", "$x \\ge 4$"]),
      correctAnswer: "$x > 4$",
      acceptedAnswersJson: null,
      explanation:
        "Add $7$ to both sides:\n$$3x > 12$$\nDivide both sides by $3$:\n$$x > 4$$",
    },
    {
      topic: "Linear Inequalities",
      difficulty: "MEDIUM",
      type: "SHORT",
      prompt: "Solve the inequality $5 - 2x \\le 11$. Express your answer in the form `x >= k` or `x <= k`.",
      optionsJson: null,
      correctAnswer: "x >= -3",
      acceptedAnswersJson: JSON.stringify(["x >= -3", "x>=-3", "x ≥ -3", "-3 <= x", "-3<=x"]),
      explanation:
        "Subtract $5$ from both sides:\n$$-2x \\le 6$$\nDivide both sides by $-2$ and **reverse the inequality sign**:\n$$x \\ge -3$$",
    },
    {
      topic: "Trigonometry",
      difficulty: "MEDIUM",
      type: "MC",
      prompt:
        "In a right-angled triangle $\\triangle ABC$ where $\\angle C = 90^\\circ$, $BC = 6\\text{ cm}$ and $AC = 8\\text{ cm}$. Find $\\tan A$.",
      optionsJson: JSON.stringify([
        "$\\dfrac{3}{4}$",
        "$\\dfrac{4}{3}$",
        "$\\dfrac{3}{5}$",
        "$\\dfrac{4}{5}$",
      ]),
      correctAnswer: "$\\dfrac{3}{4}$",
      acceptedAnswersJson: null,
      explanation:
        "For angle $A$, the opposite side is $BC = 6\\text{ cm}$ and the adjacent side is $AC = 8\\text{ cm}$:\n$$\\tan A = \\frac{\\text{Opposite}}{\\text{Adjacent}} = \\frac{6}{8} = \\frac{3}{4}$$",
    },
    {
      topic: "Trigonometry",
      difficulty: "MEDIUM",
      type: "SHORT",
      prompt:
        "Without using a calculator, find the exact value of $\\sin 30^\\circ + \\cos 60^\\circ + \\tan 45^\\circ$.",
      optionsJson: null,
      correctAnswer: "2",
      acceptedAnswersJson: JSON.stringify(["2", "2.0"]),
      explanation:
        "Substitute the exact values of special angles:\n$$\\sin 30^\\circ = \\frac{1}{2}, \\quad \\cos 60^\\circ = \\frac{1}{2}, \\quad \\tan 45^\\circ = 1$$\nTherefore:\n$$\\frac{1}{2} + \\frac{1}{2} + 1 = 2$$",
    },
    {
      topic: "Coordinate Geometry",
      difficulty: "EASY",
      type: "MC",
      prompt: "Find the distance between the points $A(1, 2)$ and $B(4, 6)$.",
      optionsJson: JSON.stringify(["$5$", "$7$", "$\\sqrt{7}$", "$25$"]),
      correctAnswer: "$5$",
      acceptedAnswersJson: null,
      explanation:
        "Apply the distance formula $AB = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$:\n$$AB = \\sqrt{(4 - 1)^2 + (6 - 2)^2} = \\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$$",
    },
    {
      topic: "Coordinate Geometry",
      difficulty: "HARD",
      type: "SHORT",
      prompt:
        "Line $L_1$ passes through $(0, 1)$ and $(2, 5)$. Line $L_2$ is perpendicular to $L_1$. Find the slope of $L_2$. (Give your answer as a fraction or decimal.)",
      optionsJson: null,
      correctAnswer: "-1/2",
      acceptedAnswersJson: JSON.stringify(["-1/2", "-0.5"]),
      explanation:
        "First find the slope of $L_1$:\n$$m_1 = \\frac{5 - 1}{2 - 0} = 2$$\nSince $L_1 \\perp L_2$, we have $m_1 \\times m_2 = -1$:\n$$2 \\times m_2 = -1 \\implies m_2 = -\\frac{1}{2}$$",
    },
    {
      topic: "Mensuration",
      difficulty: "MEDIUM",
      type: "MC",
      prompt:
        "A right circular cone has base radius $r = 3\\text{ cm}$ and height $h = 7\\text{ cm}$. Express its volume in terms of $\\pi$.",
      optionsJson: JSON.stringify([
        "$21\\pi\\text{ cm}^3$",
        "$63\\pi\\text{ cm}^3$",
        "$7\\pi\\text{ cm}^3$",
        "$14\\pi\\text{ cm}^3$",
      ]),
      correctAnswer: "$21\\pi\\text{ cm}^3$",
      acceptedAnswersJson: null,
      explanation:
        "Use the cone volume formula $V = \\dfrac{1}{3}\\pi r^2 h$:\n$$V = \\frac{1}{3}\\pi (3)^2 (7) = \\frac{1}{3}\\pi (9)(7) = 21\\pi\\text{ cm}^3$$",
    },
    {
      topic: "Mensuration",
      difficulty: "HARD",
      type: "SHORT",
      prompt:
        "A solid hemisphere has radius $r = 4\\text{ cm}$. Its total surface area is $k\\pi\\text{ cm}^2$. Find the value of $k$.",
      optionsJson: null,
      correctAnswer: "48",
      acceptedAnswersJson: JSON.stringify(["48"]),
      explanation:
        "Total surface area of a solid hemisphere = curved surface area + flat circular base:\n$$\\text{TSA} = 2\\pi r^2 + \\pi r^2 = 3\\pi r^2 = 3\\pi(4)^2 = 48\\pi\\text{ cm}^2$$\nHence $k = 48$.",
    },
    {
      topic: "Percentages",
      difficulty: "HARD",
      type: "MC",
      prompt:
        "The value of a laptop depreciates by $10\\%$ each year. If its present value is $\\$8000$, find its value after $2$ years.",
      optionsJson: JSON.stringify([
        "$\\$6480$",
        "$\\$6400$",
        "$\\$7200$",
        "$\\$6560$",
      ]),
      correctAnswer: "$\\$6480$",
      acceptedAnswersJson: null,
      explanation:
        "Apply the compound depreciation formula $V = P(1 - r)^n$:\n$$V = 8000 \\times (1 - 0.1)^2 = 8000 \\times 0.81 = \\$6480$$",
    },
  ];

  const createdQuestions = [];
  for (const q of questionData) {
    const created = await prisma.question.create({
      data: {
        ...q,
        createdById: teacher.id,
      },
    });
    createdQuestions.push(created);
  }

  // Create Today's Daily Challenge (5 questions)
  const todayChallenge = await prisma.dailyChallenge.create({
    data: {
      dateKey: todayKey,
      title: `F.3 Math Daily 5 (${todayKey})`,
      targetClass: "ALL",
      items: {
        create: [0, 1, 4, 5, 8].map((qIdx, idx) => ({
          questionId: createdQuestions[qIdx].id,
          orderIndex: idx + 1,
        })),
      },
    },
    include: { items: true },
  });

  // Create Yesterday's Daily Challenge (5 questions)
  const yesterdayChallenge = await prisma.dailyChallenge.create({
    data: {
      dateKey: yesterdayKey,
      title: `F.3 Math Daily 5 (${yesterdayKey})`,
      targetClass: "ALL",
      items: {
        create: [2, 3, 6, 7, 9].map((qIdx, idx) => ({
          questionId: createdQuestions[qIdx].id,
          orderIndex: idx + 1,
        })),
      },
    },
    include: { items: true },
  });

  // Seed Sample Submission & Attempts for Student 2 (completed today: 3/5)
  const s2Submission = await prisma.submission.create({
    data: {
      userId: student2.id,
      challengeId: todayChallenge.id,
      score: 3,
      total: 5,
    },
  });

  const s2Answers = [
    { q: createdQuestions[0], ans: "$x^2$", ok: true },
    { q: createdQuestions[1], ans: "$(3x - 4y)(3x + 4y)$", ok: true },
    { q: createdQuestions[4], ans: "x <= -3", ok: false },
    { q: createdQuestions[5], ans: "$\\dfrac{4}{3}$", ok: false },
    { q: createdQuestions[8], ans: "-0.5", ok: true },
  ];

  for (const row of s2Answers) {
    await prisma.attempt.create({
      data: {
        userId: student2.id,
        questionId: row.q.id,
        submissionId: s2Submission.id,
        userAnswer: row.ans,
        isCorrect: row.ok,
      },
    });
    if (!row.ok) {
      await prisma.mistakeItem.create({
        data: {
          userId: student2.id,
          questionId: row.q.id,
          status: "NEEDS_REVIEW",
          wrongCount: 1,
        },
      });
    }
  }

  // Seed Sample Submission & Attempts for Student 1 (completed yesterday: 4/5; hasn't done today yet so you can test Daily 5 immediately!)
  const s1Submission = await prisma.submission.create({
    data: {
      userId: student1.id,
      challengeId: yesterdayChallenge.id,
      score: 4,
      total: 5,
    },
  });

  const s1Answers = [
    { q: createdQuestions[2], ans: "(x-2)(x-3)", ok: true },
    { q: createdQuestions[3], ans: "$x > 4$", ok: true },
    { q: createdQuestions[6], ans: "1.5", ok: false },
    { q: createdQuestions[7], ans: "$5$", ok: true },
    { q: createdQuestions[9], ans: "$21\\pi\\text{ cm}^3$", ok: true },
  ];

  for (const row of s1Answers) {
    await prisma.attempt.create({
      data: {
        userId: student1.id,
        questionId: row.q.id,
        submissionId: s1Submission.id,
        userAnswer: row.ans,
        isCorrect: row.ok,
      },
    });
    if (!row.ok) {
      await prisma.mistakeItem.create({
        data: {
          userId: student1.id,
          questionId: row.q.id,
          status: "NEEDS_REVIEW",
          wrongCount: 1,
        },
      });
    }
  }

  console.log("Seed completed successfully!");
  console.log("Teacher: teacher@daily5math.edu.hk / Teacher123!");
  console.log("Students: 3A 01, 3A 02, 3B 05 / Student123!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
