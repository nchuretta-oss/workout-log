import { AppHeader } from "@/components/AppHeader";
import { AuthForm } from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <section>
          <p className="kicker">New athlete</p>
          <h2 className="mt-2 text-5xl font-bold leading-none sm:text-6xl">Join the floor.</h2>
          <p className="mt-4 max-w-md text-base text-[var(--muted)]">
            Create an account with a username, email, and password so your workouts stay with you.
          </p>
        </section>
        <section className="panel p-4 sm:p-5">
          <h3 className="mb-4 text-2xl font-bold">Create account</h3>
          <AuthForm mode="signup" />
        </section>
      </main>
    </div>
  );
}
