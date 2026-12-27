import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { WorkoutForm } from "@/components/WorkoutForm";
import { requireUser } from "@/lib/auth";
import { isWorkoutSport } from "@/lib/sports";

export const dynamic = "force-dynamic";

export default async function NewWorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ sport?: string }>;
}) {
  await requireUser();
  const { sport } = await searchParams;
  const defaultSport = isWorkoutSport(sport) ? sport : undefined;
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
        <WorkoutForm defaultSport={defaultSport} />
      </main>
    </div>
  );
}
