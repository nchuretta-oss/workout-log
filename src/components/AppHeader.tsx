import Link from "next/link";
import { SignOutButton } from "./SignOutButton";

export function AppHeader({
  action,
  signedIn = false,
  developer = false,
}: {
  action?: React.ReactNode;
  signedIn?: boolean;
  developer?: boolean;
}) {
  return (
    <header className="border-b border-[var(--line)] bg-[var(--panel)]/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href={developer ? "/dev" : "/"} className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">
            Training
          </p>
          <h1 className="truncate text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            NickFit02
          </h1>
        </Link>
        <div className="flex items-center gap-2">
          {developer ? (
            <Link href="/dev" className="text-sm font-medium text-[var(--muted)]">
              Dev
            </Link>
          ) : null}
          {action}
          {signedIn ? <SignOutButton /> : null}
        </div>
      </div>
    </header>
  );
}
