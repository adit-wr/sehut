import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { isSuperAdminName } from "@/lib/admin";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (isSuperAdminName(user.username)) {
    redirect("/superadmin");
  }

  return (
    <AppShell
      name={user.name || user.username}
      username={user.username}
      isAdmin={user.role === "ADMIN"}
    >
      {children}
    </AppShell>
  );
}
