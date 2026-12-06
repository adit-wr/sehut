import { AdminUserTable } from "@/components/admin/AdminUserTable";

export default function SuperAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  return (
    <AdminUserTable
      searchParams={searchParams}
      basePath="/superadmin"
      showAudit
    />
  );
}
