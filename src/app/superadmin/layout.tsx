import { requireSuperAdmin } from "@/lib/admin";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AutoRefresh } from "@/components/AutoRefresh";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSuperAdmin();

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader roleLabel="SUPER ADMIN" />
      <AutoRefresh />
      <main className="max-w-6xl mx-auto p-4 sm:p-6">{children}</main>
    </div>
  );
}
