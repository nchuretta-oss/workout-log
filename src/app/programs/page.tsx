import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { canManagePrograms, requireUser } from "@/lib/auth";
import { sportLabel } from "@/lib/sports";
import { listPublishedPrograms } from "@/lib/training";

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const user = await requireUser();
  const programs = await listPublishedPrograms(user.id);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">Training plans</p>
        <h2 className="mt-1 text-4xl font-bold leading-none">Programs</h2>
        <div className="mt-2 mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--muted)]">
            Open a program to follow it and log the sessions.
          </p>
          {canManagePrograms(user.role) ? (
            <Link href="/programs/new" className="btn-primary">
              Add program
            </Link>
          ) : null}
        </div>
        {programs.length === 0 ? (
          <section className="panel p-5 text-sm text-[var(--muted)]">No programs yet.</section>
        ) : (
          <ul className="space-y-3">
            {programs.map((program) => (
              <li key={program.id}>
                <Link href={`/programs/${program.id}`} className="panel block p-4">
                  <p className="kicker">{sportLabel(program.sport)}</p>
                  <p className="mt-1 text-2xl font-bold">{program.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {program.workoutCount} {program.workoutCount === 1 ? "workout" : "workouts"}
                    {program.following ? " · Following" : ""}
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
