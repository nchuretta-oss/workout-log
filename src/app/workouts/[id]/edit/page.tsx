import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { WorkoutForm } from "@/components/WorkoutForm";
import { requireUser } from "@/lib/auth";
import { displayDistance } from "@/lib/sports";
import { isVisitorId } from "@/lib/visitor";
import type { WorkoutInput } from "@/lib/types";
import { getWorkout } from "@/lib/workouts";

export const dynamic = "force-dynamic";

export default async function EditWorkoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isVisitorId(id)) notFound();
  const user = await requireUser();
  const workout = await getWorkout(user.visitorId, id);
  if (!workout) notFound();

  const distance = displayDistance(workout.distanceMeters, workout.sport);
  const initial: WorkoutInput = {
    performedOn: workout.performedOn,
    notes: workout.notes,
    sport: workout.sport,
    distanceValue: distance?.value ?? null,
    distanceUnit: distance?.unit ?? (workout.sport === "swim" ? "m" : "km"),
    durationSeconds: workout.durationSeconds,
    paceSeconds: workout.paceSeconds,
    exercises: workout.exercises.map((exercise) => ({
      name: exercise.name,
      notes: exercise.notes,
      sets: exercise.sets.map((set) => ({
        reps: set.reps,
        weight: set.weight,
        weightUnit: set.weightUnit,
        durationSeconds: set.durationSeconds,
      })),
    })),
  };

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href={`/workouts/${workout.id}`} className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">Session</p>
        <h2 className="mt-1 mb-5 text-4xl font-bold leading-none">Edit workout</h2>
        <WorkoutForm workoutId={workout.id} initial={initial} />
      </main>
    </div>
  );
}
