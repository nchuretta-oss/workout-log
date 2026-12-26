import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { requireUser } from "@/lib/auth";
import { listCoaches } from "@/lib/coaching";

export const dynamic = "force-dynamic";

export default async function CoachesPage() {
  await requireUser();
  const coaches = await listCoaches();

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">Staff</p>
        <h2 className="mt-1 text-4xl font-bold leading-none">Coaches</h2>
        <p className="mt-2 mb-5 text-sm text-[var(--muted)]">
          Open a coach profile to see their name, bio, and linked athletes.
        </p>
        {coaches.length === 0 ? (
          <section className="panel p-5 text-sm text-[var(--muted)]">No coaches yet.</section>
        ) : (
          <ul className="space-y-3">
            {coaches.map((coach) => (
              <li key={coach.id}>
                <Link href={`/coaches/${coach.id}`} className="panel block p-4">
                  <p className="text-2xl font-bold">{coach.displayName}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {coach.athletes.length} {coach.athletes.length === 1 ? "athlete" : "athletes"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
