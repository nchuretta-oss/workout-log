import { AppHeader } from "@/components/AppHeader";
import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">Create an account</h2>
        <p className="mt-2 mb-6 text-sm text-[var(--muted)]">
          Your workouts stay with this account after you sign in.
        </p>
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
          <AuthForm mode="signup" />
        </section>
      </main>
    </div>
  );
}
