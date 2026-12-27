import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { DeleteStructuredWorkoutButton } from "@/components/DeleteStructuredWorkoutButton";
import { StructurePreview } from "@/components/StructurePreview";
import { requireUser } from "@/lib/auth";
import { formatWorkoutDate } from "@/lib/format";
import { sportLabel } from "@/lib/sports";
import { getStructuredWorkout } from "@/lib/structure";
import { isVisitorId } from "@/lib/visitor-id";

export const dynamic = "force-dynamic";

export default async function StructuredWorkoutPage({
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
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="kicker">
              {sportLabel(workout.sport)}
              {workout.scheduledOn ? ` · ${formatWorkoutDate(workout.scheduledOn)}` : " · Library"}
            </p>
            <h2 className="mt-1 text-4xl font-bold leading-none">{workout.title}</h2>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Link href={`/workouts/new?from=${workout.id}`} className="btn-primary">
              Log as completed
            </Link>
            <Link
              href={`/builder/${workout.id}/edit`}
              className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide"
            >
              Edit
            </Link>
            <DeleteStructuredWorkoutButton workoutId={workout.id} />
          </div>
        </div>
        {workout.notes ? (
          <section className="panel p-4">
            <p className="kicker">Notes</p>
            <p className="mt-2 whitespace-pre-wrap">{workout.notes}</p>
          </section>
        ) : null}
        <StructurePreview steps={workout.steps} sport={workout.sport} />
      </main>
    </div>
  );
}
