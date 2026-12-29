import { requireAdmin } from "@/lib/auth";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  return <h1 className="text-2xl font-semibold">Welcome, {admin.username}</h1>;
}
