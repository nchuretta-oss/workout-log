import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { getSessionUser } from "@/lib/auth";

export default async function NotFound() {
  const user = await getSessionUser();
  return (
    <div className="min-h-screen">
      <AppHeader signedIn={Boolean(user)} developer={user?.role === "developer"} />
      <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6">
        <h2 className="text-2xl font-semibold">Workout not found</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          It may have been deleted, or it belongs to another account.
        </p>
        <Link
          href={user ? "/" : "/login"}
          className="mt-6 inline-flex rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[#1a1408]"
        >
          {user ? "Back to workouts" : "Back to sign in"}
        </Link>
      </main>
    </div>
  );
}
