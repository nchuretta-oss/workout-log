"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteStructuredWorkoutButton({ workoutId }: { workoutId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onDelete() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/builder/${workoutId}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not delete workout");
      router.push("/builder");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete workout");
      setBusy(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded-sm border border-[var(--danger)]/50 px-3 py-2 text-sm font-semibold uppercase tracking-wide text-[var(--danger)]"
      >
        Delete
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-start gap-2">
      <button type="button" onClick={onDelete} disabled={busy} className="btn-primary">
        {busy ? "Deleting…" : "Confirm delete"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase tracking-wide"
      >
        Cancel
      </button>
      {error ? <p className="w-full text-sm text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
