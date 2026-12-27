import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { StructuredWorkoutForm } from "@/components/StructuredWorkoutForm";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewStructuredWorkoutPage() {
  await requireUser();
  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href="/builder" className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">Structured training</p>
        <h2 className="mt-1 mb-5 text-4xl font-bold leading-none">Build a workout</h2>
        <StructuredWorkoutForm />
      </main>
    </div>
  );
}
