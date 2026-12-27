import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  const user = await getSessionUser();
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-16 text-center sm:px-6">
        <h2 className="text-4xl font-bold">Not found</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          That page may have been deleted, or it belongs to another account.
        </p>
        <Link href={user ? "/" : "/login"} className="btn-primary mt-6">
          {user ? "Back to training" : "Back to sign in"}
        </Link>
      </main>
    </div>
  );
}
