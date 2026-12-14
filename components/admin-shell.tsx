"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Armchair,
  BarChart3,
  ChefHat,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  MonitorPlay,
  ReceiptText,
  Settings,
  Tags,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import { USER_ROLE_LABEL } from "@/lib/format";
import type { UserRole } from "@/lib/types";
import { Logo } from "./logo";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/admin/categories", label: "Kategori", icon: Tags },
  { href: "/admin/tables", label: "Meja & QR", icon: Armchair },
  { href: "/admin/orders", label: "Pesanan", icon: ReceiptText },
  { href: "/admin/payments", label: "Pembayaran", icon: Wallet },
  { href: "/admin/reports", label: "Laporan", icon: BarChart3 },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
];

export function AdminShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: { name: string; role: UserRole };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {links.map((link) => {
        const active =
          link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-brand-500 text-white shadow-card"
                : "text-stone-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <link.icon size={18} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-stone-100">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-stone-900 p-5 lg:flex">
        <div className="mb-7 [&_a]:text-white [&_span.text-ink-faint]:text-stone-400">
          <Logo />
        </div>
        {nav}
        <div className="mt-4 space-y-1 border-t border-white/10 pt-4">
          <Link
            href="/kasir"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-stone-300 hover:bg-white/5 hover:text-white"
          >
            <MonitorPlay size={18} /> Kasir
          </Link>
          <Link
            href="/kds"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-stone-300 hover:bg-white/5 hover:text-white"
          >
            <ChefHat size={18} /> Dapur
          </Link>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-stone-400 hover:bg-white/5 hover:text-white"
          >
            <LogOut size={18} /> Keluar
          </button>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-stone-900 p-5">
            <div className="mb-6 flex items-center justify-between">
              <div className="[&_a]:text-white">
                <Logo size="sm" />
              </div>
              <button onClick={() => setOpen(false)} className="text-stone-400">
                <X size={22} />
              </button>
            </div>
            {nav}
            <button
              onClick={logout}
              className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-stone-400"
            >
              <LogOut size={18} /> Keluar
            </button>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/5 bg-white/90 px-4 backdrop-blur lg:px-8">
          <button
            onClick={() => setOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 lg:hidden"
            aria-label="Buka menu"
          >
            <MenuIcon size={18} />
          </button>
          <div className="hidden text-sm text-ink-soft lg:block">
            Panel Admin · Lentera Resto
          </div>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{user.name}</p>
              <p className="text-[11px] text-ink-faint">{USER_ROLE_LABEL[user.role]}</p>
            </div>
          </div>
        </header>
        <main className="px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
