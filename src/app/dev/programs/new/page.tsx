import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { ProgramForm } from "@/components/ProgramForm";
import { requireDeveloper } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewProgramPage() {
  await requireDeveloper();
  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href="/dev" className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">Dev mode</p>
        <h2 className="mt-1 mb-5 text-4xl font-bold leading-none">Add a program</h2>
        <ProgramForm />
      </main>
    </div>
  );
}
