"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  PROGRAM_SPORTS,
  WORKOUT_SPORTS,
  sportLabel,
  type ProgramSport,
  type WorkoutSport,
} from "@/lib/sports";

type LibraryWorkout = {
  id: string;
  title: string;
  sport: WorkoutSport;
};

type WorkoutDraft = {
  title: string;
  notes: string;
  sport: WorkoutSport;
  structuredWorkoutId: string;
};

export function ProgramForm({
  library,
  afterSave,
}: {
  library: LibraryWorkout[];
  afterSave: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sport, setSport] = useState<ProgramSport>("triathlon");
  const [workouts, setWorkouts] = useState<WorkoutDraft[]>([
    { title: "", notes: "", sport: "swim", structuredWorkoutId: "" },
  ]);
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
          sport,
          workouts: workouts
            .filter((workout) => workout.title.trim() || workout.structuredWorkoutId)
            .map((workout) => ({
              ...workout,
              structuredWorkoutId: workout.structuredWorkoutId || null,
            })),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save program");
      router.push(afterSave);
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
        <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Sport</span>
        <select
          value={sport}
          onChange={(event) => setSport(event.target.value as ProgramSport)}
          className="field"
        >
          {PROGRAM_SPORTS.map((option) => (
            <option key={option} value={option}>
              {sportLabel(option)}
            </option>
          ))}
        </select>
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
        <section key={index} className="panel p-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
              Structured workout
            </span>
            <select
              value={workout.structuredWorkoutId}
              onChange={(event) => {
                const selected = library.find((item) => item.id === event.target.value);
                setWorkouts((current) =>
                  current.map((item, i) =>
                    i === index
                      ? {
                          ...item,
                          structuredWorkoutId: event.target.value,
                          title: selected?.title ?? item.title,
                          sport: selected?.sport ?? item.sport,
                        }
                      : item,
                  ),
                );
              }}
              className="field"
            >
              <option value="">No structured workout</option>
              {library.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} · {sportLabel(item.sport)}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block">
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
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Sport</span>
            <select
              value={workout.sport}
              onChange={(event) =>
                setWorkouts((current) =>
                  current.map((item, i) =>
                    i === index ? { ...item, sport: event.target.value as WorkoutSport } : item,
                  ),
                )
              }
              className="field"
            >
              {WORKOUT_SPORTS.map((option) => (
                <option key={option} value={option}>
                  {sportLabel(option)}
                </option>
              ))}
            </select>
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
        onClick={() =>
          setWorkouts((current) => [
            ...current,
            { title: "", notes: "", sport: "run", structuredWorkoutId: "" },
          ])
        }
        className="panel w-full px-4 py-3 text-sm font-semibold"
      >
        Add workout
      </button>
      {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Saving…" : "Save program"}
      </button>
    </form>
  );
}
