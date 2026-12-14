import Link from "next/link";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "lg" ? "h-14 w-14 text-3xl" : size === "sm" ? "h-9 w-9 text-lg" : "h-11 w-11 text-2xl";
  const title = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-lg";

  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span
        className={`grid ${dims} place-items-center rounded-2xl bg-ink text-white shadow-card`}
        aria-hidden
      >
        🏮
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`${title} font-extrabold tracking-tight`}>Lentera Resto</span>
        {size !== "sm" && (
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink-faint">
            QR Menu
          </span>
        )}
      </span>
    </Link>
  );
}
