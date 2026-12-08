import { redirect } from "next/navigation";
import { isSuperAdminName, requireAdmin } from "@/lib/admin";
import { AutoRefresh } from "@/components/AutoRefresh";

export default async function AdminSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (isSuperAdminName(admin.username)) {
    redirect("/superadmin");
  }
  return (
    <>
      <AutoRefresh />
      {children}
    </>
  );
}
