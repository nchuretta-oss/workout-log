"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { username, password } : { username, email, password },
        ),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        role?: string;
        needsEmail?: boolean;
      };
      if (!response.ok) {
        throw new Error(data.error || "Could not continue");
      }
      if (data.role === "developer") {
        router.push("/dev");
      } else if (data.needsEmail) {
        router.push("/account");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
          {mode === "login" ? "Username or email" : "Username"}
        </span>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete={mode === "login" ? "username" : "username"}
          required
          className="field"
        />
      </label>
      {mode === "signup" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            className="field"
          />
        </label>
      ) : null}
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Password</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          className="field"
        />
      </label>
      {error ? (
        <p className="rounded-sm border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
      </button>
      <p className="text-center text-sm text-[var(--muted)]">
        {mode === "login" ? (
          <>
            Need an account?{" "}
            <Link href="/signup" className="font-medium text-[var(--accent)]">
              Sign up
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[var(--accent)]">
              Sign in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
