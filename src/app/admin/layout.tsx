import { notFound, redirect } from "next/navigation";
import { isSuperAdminName, requireAdmin } from "@/lib/admin";
import { AdminHeader } from "@/components/admin/AdminHeader";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  // Super admin punya panel sendiri di /superadmin
  if (isSuperAdminName(admin.username)) {
    redirect("/superadmin");
  }
  if (!admin) notFound();

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader roleLabel="ADMIN" backHref="/dashboard" />
      <main className="max-w-6xl mx-auto p-4 sm:p-6">{children}</main>
    </div>
  );
}
