"use client";

import { useRouter } from "next/navigation";

export function SignOutButton() {
  const router = useRouter();

  async function onSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onSignOut}
      className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide text-[var(--muted)]"
    >
      Sign out
    </button>
  );
}
