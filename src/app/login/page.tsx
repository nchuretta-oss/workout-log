import { AppHeader } from "@/components/AppHeader";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <section>
          <p className="kicker">Session start</p>
          <h2 className="mt-2 text-5xl font-bold leading-none sm:text-6xl">Train. Log. Repeat.</h2>
          <p className="mt-4 max-w-md text-base text-[var(--muted)]">
            Sign in to open your NickFit02 training log, coach profile, and linked athletes.
          </p>
        </section>
        <section className="panel p-4 sm:p-5">
          <h3 className="mb-4 text-2xl font-bold">Sign in</h3>
          <AuthForm mode="login" />
        </section>
      </main>
    </div>
  );
}
