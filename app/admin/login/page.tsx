import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/session";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));
  const { next } = await searchParams;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-300/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-amber-200/50 blur-3xl" />

      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink text-3xl shadow-card">
            🏮
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight">Lentera Resto</h1>
          <p className="text-sm text-ink-soft">Masuk ke panel Lentera Resto</p>
        </div>

        <LoginForm next={next ?? "/admin"} />

        <p className="mt-5 text-center text-[11px] leading-relaxed text-ink-faint">
          Akun demo tersedia di dalam formulir · Admin, Kasir, dan Dapur.
        </p>
      </div>
    </main>
  );
}
