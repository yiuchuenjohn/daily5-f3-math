import { NextResponse } from "next/server";
import Papa from "papaparse";
import { prisma } from "@/lib/prisma";
import { requireRole, hashPassword } from "@/lib/auth";

interface StudentCsvRow {
  name?: string;
  className?: string;
  classNo?: string;
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  const { error, status } = await requireRole("TEACHER");
  if (error) {
    return NextResponse.json({ error }, { status });
  }

  try {
    const body = await request.json();
    const { csvText } = body as { csvText?: string };

    if (!csvText || !csvText.trim()) {
      return NextResponse.json(
        { error: "Please provide CSV content." },
        { status: 400 }
      );
    }

    const parsed = Papa.parse<StudentCsvRow>(csvText.trim(), {
      header: true,
      skipEmptyLines: true,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      return NextResponse.json(
        { error: "Could not parse CSV. Check header format." },
        { status: 400 }
      );
    }

    let created = 0;
    let updated = 0;
    const skipped: string[] = [];

    for (let i = 0; i < parsed.data.length; i++) {
      const row = parsed.data[i];
      const name = row.name?.trim();
      const className = row.className?.trim().toUpperCase();
      const rawNo = row.classNo?.trim();
      const password = row.password?.trim() || "Student123!";
      const email = row.email?.trim().toLowerCase() || null;

      if (!name || !className || !rawNo) {
        skipped.push(`Row ${i + 2}: missing name, className, or classNo`);
        continue;
      }

      const classNo = /^\d+$/.test(rawNo) ? rawNo.padStart(2, "0") : rawNo;
      const passwordHash = await hashPassword(password);

      const existing = await prisma.user.findUnique({
        where: { className_classNo: { className, classNo } },
      });

      if (existing) {
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            name,
            ...(email ? { email } : {}),
            passwordHash,
          },
        });
        updated += 1;
      } else {
        await prisma.user.create({
          data: {
            role: "STUDENT",
            name,
            className,
            classNo,
            email:
              email ||
              `${className.toLowerCase()}${classNo}@daily5math.edu.hk`,
            passwordHash,
          },
        });
        created += 1;
      }
    }

    return NextResponse.json({
      created,
      updated,
      skipped,
    });
  } catch (err) {
    console.error("Student CSV import error:", err);
    return NextResponse.json(
      { error: "Failed to import student accounts." },
      { status: 500 }
    );
  }
}
