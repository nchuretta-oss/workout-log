"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type WorkoutDraft = { title: string; notes: string };

export function ProgramForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [workouts, setWorkouts] = useState<WorkoutDraft[]>([{ title: "", notes: "" }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/programs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          workouts: workouts.filter((workout) => workout.title.trim()),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save program");
      router.push("/dev");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save program");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Program name</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} required className="field" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          className="field min-h-24"
        />
      </label>
      {workouts.map((workout, index) => (
        <section key={index} className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
              Workout {index + 1}
            </span>
            <input
              value={workout.title}
              onChange={(event) =>
                setWorkouts((current) =>
                  current.map((item, i) => (i === index ? { ...item, title: event.target.value } : item)),
                )
              }
              className="field"
            />
          </label>
          <label className="mt-3 block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Notes</span>
            <textarea
              value={workout.notes}
              onChange={(event) =>
                setWorkouts((current) =>
                  current.map((item, i) => (i === index ? { ...item, notes: event.target.value } : item)),
                )
              }
              rows={2}
              className="field"
            />
          </label>
        </section>
      ))}
      <button
        type="button"
        onClick={() => setWorkouts((current) => [...current, { title: "", notes: "" }])}
        className="w-full rounded-2xl border border-[var(--line)] px-4 py-3 text-sm font-semibold"
      >
        Add workout
      </button>
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-2xl bg-[var(--accent)] px-4 py-3.5 text-base font-semibold text-[#1a1408] disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save program"}
      </button>
    </form>
  );
}
