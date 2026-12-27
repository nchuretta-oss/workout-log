"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteWorkoutButton({ workoutId }: { workoutId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/workouts/${workoutId}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not delete workout");
      }
      router.push("/");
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
        className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-medium text-[var(--danger)]"
      >
        Delete
      </button>
    );
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <p className="text-sm text-[var(--muted)]">Delete this workout?</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm font-medium"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          className="rounded-xl bg-[var(--danger)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Deleting…" : "Confirm delete"}
        </button>
      </div>
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
