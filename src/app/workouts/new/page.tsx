import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { WorkoutForm } from "@/components/WorkoutForm";
import { requireUser } from "@/lib/auth";
import { displayDistance, isWorkoutSport } from "@/lib/sports";
import { getStructuredWorkout, structureOutline } from "@/lib/structure";
import { getVisibleProgram } from "@/lib/training";
import type { WorkoutInput } from "@/lib/types";
import { isVisitorId } from "@/lib/visitor-id";

export const dynamic = "force-dynamic";

export default async function NewWorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ sport?: string; from?: string; program?: string; item?: string }>;
}) {
  const user = await requireUser();
  const { sport, from, program, item } = await searchParams;
  const defaultSport = isWorkoutSport(sport) ? sport : undefined;
  let initial: WorkoutInput | undefined;

  if (from && isVisitorId(from)) {
    const structured = await getStructuredWorkout(user.id, from);
    if (structured) {
      const distance = displayDistance(
        structured.plannedDistanceMeters > 0 ? structured.plannedDistanceMeters : null,
        structured.sport,
      );
      initial = {
        performedOn: structured.scheduledOn ?? "",
        notes: [structured.title, structureOutline(structured.steps, structured.sport)]
          .filter(Boolean)
          .join("\n\n"),
        sport: structured.sport,
        distanceValue: distance?.value ?? null,
        distanceUnit: distance?.unit ?? (structured.sport === "swim" ? "m" : "km"),
        durationSeconds: structured.plannedDurationSeconds || null,
        paceSeconds: null,
        exercises: [],
      };
    }
  } else if (program && isVisitorId(program)) {
    const visible = await getVisibleProgram(user.id, program);
    const index = Number(item ?? "0");
    const planned = visible?.workouts[index];
    if (planned) {
      initial = {
        performedOn: "",
        notes: planned.notes || planned.title,
        sport: planned.sport,
        distanceValue: null,
        distanceUnit: planned.sport === "swim" ? "m" : "km",
        durationSeconds: null,
        paceSeconds: null,
        exercises: [],
      };
    }
  }

  if (initial && !initial.performedOn) {
    const now = new Date();
    initial.performedOn = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href="/" className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">New session</p>
        <h2 className="mt-1 mb-5 text-4xl font-bold leading-none">Log a workout</h2>
        <WorkoutForm defaultSport={defaultSport} initial={initial} />
      </main>
    </div>
  );
}
