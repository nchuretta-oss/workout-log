import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { SignOutButton } from "./SignOutButton";

export async function AppHeader({ action }: { action?: React.ReactNode }) {
  const user = await getSessionUser();
  const homeHref = user?.role === "developer" ? "/dev" : "/";

  return (
    <header className="border-b border-[var(--line)] bg-[var(--panel)]/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link href={homeHref} className="min-w-0">
          <p className="kicker">Athletic training</p>
          <h1 className="truncate text-3xl font-bold leading-none text-[var(--text)] sm:text-4xl">
            NickFit02
          </h1>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {user ? (
            <>
              <Link href="/" className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide">
                Log
              </Link>
              <Link href="/metrics" className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide">
                Graphs
              </Link>
              <Link href="/programs" className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide">
                Programs
              </Link>
              <Link href="/builder" className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide">
                Builder
              </Link>
              <Link href="/coaches" className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide">
                Coaches
              </Link>
              <Link href="/account" className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide">
                Account
              </Link>
              {user.role === "coach" ? (
                <Link
                  href={`/coaches/${user.id}`}
                  className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide"
                >
                  My profile
                </Link>
              ) : null}
              {user.role === "developer" ? (
                <Link href="/dev" className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide">
                  Dev
                </Link>
              ) : null}
            </>
          ) : null}
          {action}
          {user ? <SignOutButton /> : null}
        </div>
      </div>
    </header>
  );
}
