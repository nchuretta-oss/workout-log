import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { WorkoutForm } from "@/components/WorkoutForm";

export default function NewWorkoutPage() {
  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href="/" className="text-sm font-medium text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">Log a workout</h2>
        <WorkoutForm />
      </main>
    </div>
  );
}
