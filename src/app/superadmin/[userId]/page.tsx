import { AdminUserDetail } from "@/components/admin/AdminUserDetail";

export default async function SuperAdminUserDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  return <AdminUserDetail userId={userId} basePath="/superadmin" canManage />;
}
