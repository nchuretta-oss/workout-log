import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { WorkoutForm } from "@/components/WorkoutForm";
import { requireUser } from "@/lib/auth";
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

  const initial: WorkoutInput = {
    performedOn: workout.performedOn,
    notes: workout.notes,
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
        signedIn
        developer={user.role === "developer"}
        action={
          <Link href={`/workouts/${workout.id}`} className="text-sm font-medium text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">Edit workout</h2>
        <WorkoutForm workoutId={workout.id} initial={initial} />
      </main>
    </div>
  );
}
