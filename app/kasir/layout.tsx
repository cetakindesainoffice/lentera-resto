import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/session";

export default async function KasirLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login?next=/kasir");
  if (user.role !== "ADMIN" && user.role !== "KASIR") redirect(homeForRole(user.role));

  return children;
}
