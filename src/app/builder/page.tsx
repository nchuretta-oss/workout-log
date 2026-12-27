import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { requireUser } from "@/lib/auth";
import { formatDuration, formatWorkoutDate } from "@/lib/format";
import { formatDistance, sportLabel } from "@/lib/sports";
import { listStructuredWorkouts } from "@/lib/structure";

export const dynamic = "force-dynamic";

export default async function BuilderLibraryPage() {
  const user = await requireUser();
  const workouts = await listStructuredWorkouts(user.id);

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href="/builder/new" className="btn-primary hidden sm:inline-flex">
            Build workout
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-28 sm:px-6 sm:pb-10">
        <p className="kicker">Structured training</p>
        <h2 className="mt-1 text-4xl font-bold leading-none">Workout builder</h2>
        <p className="mt-2 mb-5 text-sm text-[var(--muted)]">
          Build swim, bike, run, strength, and other sessions with warmup, work, recovery, and cooldown.
        </p>
        {workouts.length === 0 ? (
          <section className="panel px-5 py-10 text-center">
            <p className="text-2xl font-bold">No structured workouts yet</p>
            <Link href="/builder/new" className="btn-primary mt-6">
              Build your first workout
            </Link>
          </section>
        ) : (
          <ul className="space-y-3">
            {workouts.map((workout) => (
              <li key={workout.id}>
                <Link href={`/builder/${workout.id}`} className="panel block p-4">
                  <p className="kicker">
                    {sportLabel(workout.sport)}
                    {workout.scheduledOn ? ` · ${formatWorkoutDate(workout.scheduledOn)}` : " · Library"}
                  </p>
                  <p className="mt-1 text-2xl font-bold">{workout.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {[
                      workout.plannedDurationSeconds > 0
                        ? formatDuration(workout.plannedDurationSeconds)
                        : null,
                      workout.plannedDistanceMeters > 0
                        ? formatDistance(workout.plannedDistanceMeters, workout.sport)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <div className="fixed inset-x-0 bottom-0 border-t border-[var(--line)] bg-[var(--bg)]/95 p-3 sm:hidden">
        <Link href="/builder/new" className="btn-primary w-full">
          Build workout
        </Link>
      </div>
    </div>
  );
}
