# Daily5 F.3 Math Portal

A full-stack daily mathematics practice, analytics, and Gemini AI question generation portal built for Hong Kong Form 3 (EMI) students and teachers.

## Features Included (Phases 1–4)

- **Authentication & Strict RBAC**: Dual login via **Class + Class No.** (`3A` + `01`) or **Email + Password**, protected by HTTP-only JWT cookies and Edge middleware.
- **Student Portal (`/student`)**:
  - **Daily 5 Challenge**: Automatic 00:00 HKT (`Asia/Hong_Kong`) daily rollover, KaTeX LaTeX rendering, streak counter, instant grading (MC + math-friendly Short Answer), and step-by-step solutions.
  - **Personal Mistake Review**: Automatic collection of missed questions, Topic & Status filtering, interactive Retry Mode, and **Mark as Mastered**.
- **Teacher Dashboard (`/teacher`)**:
  - **Overview**: Class completion rates, average scores, pending students list, and **CSV Bulk Student Import**.
  - **Analytics & Reports**: Topic mastery bar chart (Recharts), high-frequency mistakes leaderboard, and individual student performance reports with score trend charts.
  - **Question Bank**: Full CRUD with live KaTeX preview, JSON/CSV bulk import, and Daily 5 scheduling by date and class.
  - **AI Question Generator**: Server-side Gemini API (`@google/genai`) with Structured Outputs JSON Schema, Human-in-the-Loop KaTeX preview, inline editing, single-question regeneration, and one-click **Save to Question Bank** or **Schedule to Daily Challenge**.

## Local Quick Start (PostgreSQL)

```bash
cp .env.example .env
# Set DATABASE_URL to a dedicated empty development PostgreSQL database
# Set JWT_SECRET to a random string of at least 32 characters
# Optional: Add your GEMINI_API_KEY in .env for the AI Question Generator
npm install
npm run db:push
ALLOW_DEMO_SEED=true npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Accounts (Seed Data)

| Role | Login Method | Credentials |
| :--- | :--- | :--- |
| Teacher | Email & Password | `teacher@daily5math.edu.hk` / `Teacher123!` |
| Student 1 (3A 01) | Class & No. | `3A` + `01` / `Student123!` (Daily 5 ready) |
| Student 2 (3A 02) | Class & No. | `3A` + `02` / `Student123!` (Completed today) |
| Student 3 (3B 05) | Class & No. | `3B` + `05` / `Student123!` (Not yet completed) |

## Deploying Online for Your Students (Vercel + Neon/Supabase PostgreSQL)

This project uses PostgreSQL. For a hosted test deployment:

1. **Create a free PostgreSQL database** on [Neon](https://neon.com/pricing) or [Supabase](https://supabase.com/database) and copy the `DATABASE_URL` connection string.
2. **Confirm Prisma provider** in `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. **Push to a Private GitHub repository** (`.gitignore` already excludes `.env` and `dev.db`).
4. **Import the repo in Vercel** and set these **Environment Variables** in Project Settings:
   - `DATABASE_URL`: Your Neon / Supabase PostgreSQL URL
   - `JWT_SECRET`: A strong random string (32+ characters)
   - `GEMINI_API_KEY`: Your Google Gemini API key (server-side only; never use `NEXT_PUBLIC_`)
   - `GEMINI_MODEL`: `gemini-2.5-flash`
   - `APP_TIMEZONE`: `Asia/Hong_Kong`
5. **Initialize the production tables & seed accounts** (run once from your terminal with `DATABASE_URL` pointing to your cloud Postgres):
   ```bash
   npx prisma db push
   # Demo accounts: only for a dedicated, empty, non-production database
   ALLOW_DEMO_SEED=true npm run db:seed
   ```
   After deployment, share your `https://<your-project>.vercel.app` link with students and use **Overview → Import Students (CSV)** to upload your class lists.
