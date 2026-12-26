import Link from "next/link";

export function AppHeader({ action }: { action?: React.ReactNode }) {
  return (
    <header className="border-b border-[var(--line)] bg-[var(--panel)]/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href="/" className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">
            Training log
          </p>
          <h1 className="truncate text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            Workout Log
          </h1>
        </Link>
        {action}
      </div>
    </header>
  );
}
