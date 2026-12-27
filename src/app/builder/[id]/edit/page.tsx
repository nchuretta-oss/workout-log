import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { StructuredWorkoutForm } from "@/components/StructuredWorkoutForm";
import { requireUser } from "@/lib/auth";
import { getStructuredWorkout } from "@/lib/structure";
import { isVisitorId } from "@/lib/visitor-id";

export const dynamic = "force-dynamic";

export default async function EditStructuredWorkoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  if (!isVisitorId(id)) notFound();
  const workout = await getStructuredWorkout(user.id, id);
  if (!workout) notFound();

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link
            href={`/builder/${workout.id}`}
            className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]"
          >
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">Structured training</p>
        <h2 className="mt-1 mb-5 text-4xl font-bold leading-none">Edit workout</h2>
        <StructuredWorkoutForm
          workoutId={workout.id}
          initial={{
            title: workout.title,
            sport: workout.sport,
            scheduledOn: workout.scheduledOn,
            notes: workout.notes,
            steps: workout.steps,
          }}
        />
      </main>
    </div>
  );
}
