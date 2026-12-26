import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { requireUser } from "@/lib/auth";
import { formatWorkoutDate } from "@/lib/format";
import { listWorkouts } from "@/lib/workouts";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  const workouts = await listWorkouts(user.visitorId);

  return (
    <div className="min-h-screen">
      <AppHeader
        signedIn
        developer={user.role === "developer"}
        action={
          <Link
            href="/workouts/new"
            className="hidden rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[#1a1408] sm:inline-flex"
          >
            Log workout
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-6 pb-28 sm:px-6 sm:pb-10">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Past workouts</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Signed in as {user.username}. Workouts stay with this account.
            </p>
          </div>
        </div>

        {workouts.length === 0 ? (
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-5 py-10 text-center">
            <p className="text-lg font-medium">No workouts yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
              Log a session with the date, exercises, sets, reps, weight or duration, and notes.
            </p>
            <Link
              href="/workouts/new"
              className="mt-6 inline-flex rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[#1a1408]"
            >
              Log your first workout
            </Link>
          </section>
        ) : (
          <ul className="space-y-3">
            {workouts.map((workout) => (
              <li key={workout.id}>
                <Link
                  href={`/workouts/${workout.id}`}
                  className="block rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 transition hover:border-[var(--accent)]/70"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--accent)]">
                        {formatWorkoutDate(workout.performedOn)}
                      </p>
                      <p className="mt-1 truncate text-lg font-semibold">
                        {workout.exerciseNames.join(" · ") || "Workout"}
                      </p>
                      {workout.notes ? (
                        <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{workout.notes}</p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-sm text-[var(--muted)]">
                      {workout.setCount} {workout.setCount === 1 ? "set" : "sets"}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-[var(--line)] bg-[var(--bg)]/95 p-3 sm:hidden">
        <Link
          href="/workouts/new"
          className="flex w-full items-center justify-center rounded-2xl bg-[var(--accent)] px-4 py-3.5 text-base font-semibold text-[#1a1408]"
        >
          Log workout
        </Link>
      </div>
    </div>
  );
}
