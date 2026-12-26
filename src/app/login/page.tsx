import { AppHeader } from "@/components/AppHeader";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
        <p className="mt-2 mb-6 text-sm text-[var(--muted)]">
          Sign in to open your NickFit02 workout log.
        </p>
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
          <AuthForm mode="login" />
        </section>
      </main>
    </div>
  );
}
