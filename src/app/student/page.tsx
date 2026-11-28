import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { StudentPortalClient } from "@/components/StudentPortalClient";

export default async function StudentPortalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect("/teacher");

  const classLabel =
    user.className && user.classNo
      ? `Class ${user.className} (#${user.classNo})`
      : "F.3 Student";

  return (
    <StudentPortalClient
      userName={user.name}
      classLabel={classLabel}
      initialStreak={user.streakCount}
    />
  );
}
