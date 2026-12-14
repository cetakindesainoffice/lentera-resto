import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/session";

export default async function KdsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login?next=/kds");
  if (user.role !== "ADMIN" && user.role !== "DAPUR") redirect(homeForRole(user.role));

  return children;
}
