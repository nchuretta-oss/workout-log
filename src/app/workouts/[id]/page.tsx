import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { DeleteWorkoutButton } from "@/components/DeleteWorkoutButton";
import { requireUser } from "@/lib/auth";
import { formatDuration, formatWorkoutDate } from "@/lib/format";
import { formatDistance, formatPace, sportLabel } from "@/lib/sports";
import { isVisitorId } from "@/lib/visitor";
import { getWorkout } from "@/lib/workouts";

export const dynamic = "force-dynamic";

export default async function WorkoutDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isVisitorId(id)) notFound();
  const user = await requireUser();
  const workout = await getWorkout(user.visitorId, id);
  if (!workout) notFound();

  const sessionBits = [
    formatDistance(workout.distanceMeters, workout.sport),
    workout.durationSeconds !== null ? formatDuration(workout.durationSeconds) : null,
    formatPace(workout.sport, workout.paceSeconds),
  ].filter(Boolean);

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href="/" className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
            All workouts
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="kicker">
              {sportLabel(workout.sport)} · {formatWorkoutDate(workout.performedOn)}
            </p>
            <h2 className="mt-1 text-4xl font-bold leading-none">{sportLabel(workout.sport)}</h2>
            {sessionBits.length > 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">{sessionBits.join(" · ")}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Link href={`/workouts/${workout.id}/edit`} className="btn-primary">
              Edit
            </Link>
            <DeleteWorkoutButton workoutId={workout.id} />
          </div>
        </div>

        {workout.notes ? (
          <section className="panel mb-4 p-4">
            <h3 className="text-sm font-medium text-[var(--muted)]">Notes</h3>
            <p className="mt-2 whitespace-pre-wrap">{workout.notes}</p>
          </section>
        ) : null}

        <div className="space-y-4">
          {workout.exercises.map((exercise) => (
            <section key={exercise.id} className="panel p-4">
              <h3 className="text-lg font-semibold">{exercise.name}</h3>
              {exercise.notes ? (
                <p className="mt-1 text-sm text-[var(--muted)]">{exercise.notes}</p>
              ) : null}
              <ul className="mt-3 divide-y divide-[var(--line)]">
                {exercise.sets.map((set, index) => (
                  <li key={set.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="font-medium text-[var(--muted)]">Set {index + 1}</span>
                    <span className="text-right">
                      {[
                        set.reps !== null ? `${set.reps} reps` : null,
                        set.weight !== null ? `${set.weight} ${set.weightUnit}` : null,
                        set.durationSeconds !== null ? formatDuration(set.durationSeconds) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
