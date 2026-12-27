"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LinkAccountsForm({
  accounts,
}: {
  accounts: { username: string; role: string }[];
}) {
  const router = useRouter();
  const [coachUsername, setCoachUsername] = useState("");
  const [athleteUsername, setAthleteUsername] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/dev/links", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ coachUsername, athleteUsername }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not link accounts");
      setCoachUsername("");
      setAthleteUsername("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not link accounts");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Coach username</span>
          <input
            list="coach-accounts"
            value={coachUsername}
            onChange={(event) => setCoachUsername(event.target.value)}
            required
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Athlete username</span>
          <input
            list="athlete-accounts"
            value={athleteUsername}
            onChange={(event) => setAthleteUsername(event.target.value)}
            required
            className="field"
          />
        </label>
      </div>
      <datalist id="coach-accounts">
        {accounts.map((account) => (
          <option key={`coach-${account.username}`} value={account.username} />
        ))}
      </datalist>
      <datalist id="athlete-accounts">
        {accounts.map((account) => (
          <option key={`athlete-${account.username}`} value={account.username} />
        ))}
      </datalist>
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
        {busy ? "Linking…" : "Link athlete to coach"}
      </button>
    </form>
  );
}
