import { AddEmailForm } from "@/components/AddEmailForm";
import { AppHeader } from "@/components/AppHeader";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-xl px-4 py-6 sm:px-6">
        <p className="kicker">Your account</p>
        <h2 className="mt-1 text-4xl font-bold leading-none">Account</h2>
        <section className="panel mt-5 space-y-3 p-4">
          <p>
            <span className="kicker block">Username</span>
            <span className="mt-1 block text-2xl font-bold">{user.username}</span>
          </p>
          <p>
            <span className="kicker block">Email</span>
            <span className="mt-1 block text-lg">{user.email || "No email on this account yet."}</span>
          </p>
        </section>
        {user.email ? null : (
          <section className="panel mt-4 p-4">
            <p className="kicker">Add email</p>
            <p className="mt-2 mb-4 text-sm text-[var(--muted)]">
              This account can still sign in with the username. Add an email so you can also sign in
              with that address.
            </p>
            <AddEmailForm />
          </section>
        )}
      </main>
    </div>
  );
}
