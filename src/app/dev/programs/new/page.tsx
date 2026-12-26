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
        signedIn
        developer
        action={
          <Link href="/dev" className="text-sm font-medium text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">Add a program</h2>
        <ProgramForm />
      </main>
    </div>
  );
}
