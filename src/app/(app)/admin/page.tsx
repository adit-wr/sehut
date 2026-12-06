import { AdminUserTable } from "@/components/admin/AdminUserTable";

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  return (
    <AdminUserTable
      searchParams={searchParams}
      basePath="/admin"
      showAudit={false}
    />
  );
}
