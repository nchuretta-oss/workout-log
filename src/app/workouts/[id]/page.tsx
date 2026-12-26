import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { DeleteWorkoutButton } from "@/components/DeleteWorkoutButton";
import { requireUser } from "@/lib/auth";
import { formatDuration, formatWorkoutDate } from "@/lib/format";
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

  return (
    <div className="min-h-screen">
      <AppHeader
        signedIn
        developer={user.role === "developer"}
        action={
          <Link href="/" className="text-sm font-medium text-[var(--muted)]">
            All workouts
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--accent)]">
              {formatWorkoutDate(workout.performedOn)}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">Workout</h2>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Link
              href={`/workouts/${workout.id}/edit`}
              className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[#1a1408]"
            >
              Edit
            </Link>
            <DeleteWorkoutButton workoutId={workout.id} />
          </div>
        </div>

        {workout.notes ? (
          <section className="mb-4 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
            <h3 className="text-sm font-medium text-[var(--muted)]">Notes</h3>
            <p className="mt-2 whitespace-pre-wrap">{workout.notes}</p>
          </section>
        ) : null}

        <div className="space-y-4">
          {workout.exercises.map((exercise) => (
            <section
              key={exercise.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4"
            >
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
