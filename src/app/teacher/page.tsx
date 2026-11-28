import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { TeacherDashboardClient } from "@/components/teacher/TeacherDashboardClient";

export default async function TeacherDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/student");

  return <TeacherDashboardClient teacherName={user.name} />;
}
