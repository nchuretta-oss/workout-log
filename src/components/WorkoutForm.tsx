"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { WeightUnit, WorkoutInput } from "@/lib/types";
import { todayLocal } from "@/lib/format";

type SetDraft = {
  reps: string;
  weight: string;
  durationMinutes: string;
  durationSeconds: string;
};

type ExerciseDraft = {
  name: string;
  notes: string;
  sets: SetDraft[];
};

function emptySet(): SetDraft {
  return { reps: "", weight: "", durationMinutes: "", durationSeconds: "" };
}

function emptyExercise(): ExerciseDraft {
  return { name: "", notes: "", sets: [emptySet()] };
}

function toDraft(input?: WorkoutInput): { performedOn: string; notes: string; unit: WeightUnit; exercises: ExerciseDraft[] } {
  if (!input) {
    return {
      performedOn: todayLocal(),
      notes: "",
      unit: "lb",
      exercises: [emptyExercise()],
    };
  }
  const unit = input.exercises[0]?.sets[0]?.weightUnit ?? "lb";
  return {
    performedOn: input.performedOn,
    notes: input.notes,
    unit,
    exercises: input.exercises.map((exercise) => ({
      name: exercise.name,
      notes: exercise.notes,
      sets: exercise.sets.map((set) => ({
        reps: set.reps === null ? "" : String(set.reps),
        weight: set.weight === null ? "" : String(set.weight),
        durationMinutes:
          set.durationSeconds === null ? "" : String(Math.floor(set.durationSeconds / 60)),
        durationSeconds:
          set.durationSeconds === null ? "" : String(set.durationSeconds % 60),
      })),
    })),
  };
}

function parseOptionalInt(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed);
  return Number.isFinite(number) ? number : Number.NaN;
}

export function WorkoutForm({
  workoutId,
  initial,
}: {
  workoutId?: string;
  initial?: WorkoutInput;
}) {
  const router = useRouter();
  const start = useMemo(() => toDraft(initial), [initial]);
  const [performedOn, setPerformedOn] = useState(start.performedOn);
  const [notes, setNotes] = useState(start.notes);
  const [unit, setUnit] = useState<WeightUnit>(start.unit);
  const [exercises, setExercises] = useState<ExerciseDraft[]>(start.exercises);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateExercise(index: number, patch: Partial<ExerciseDraft>) {
    setExercises((current) =>
      current.map((exercise, i) => (i === index ? { ...exercise, ...patch } : exercise)),
    );
  }

  function updateSet(exerciseIndex: number, setIndex: number, patch: Partial<SetDraft>) {
    setExercises((current) =>
      current.map((exercise, i) => {
        if (i !== exerciseIndex) return exercise;
        return {
          ...exercise,
          sets: exercise.sets.map((set, j) => (j === setIndex ? { ...set, ...patch } : set)),
        };
      }),
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload: WorkoutInput = {
        performedOn,
        notes,
        exercises: exercises.map((exercise) => ({
          name: exercise.name,
          notes: exercise.notes,
          sets: exercise.sets.map((set) => {
            const minutes = parseOptionalInt(set.durationMinutes);
            const seconds = parseOptionalInt(set.durationSeconds);
            const reps = parseOptionalInt(set.reps);
            const weight = set.weight.trim() === "" ? null : Number(set.weight);
            const hasDuration = set.durationMinutes.trim() !== "" || set.durationSeconds.trim() !== "";
            if (
              (reps !== null && !Number.isInteger(reps)) ||
              (weight !== null && !Number.isFinite(weight)) ||
              (minutes !== null && !Number.isInteger(minutes)) ||
              (seconds !== null && !Number.isInteger(seconds))
            ) {
              throw new Error("Reps, weight, and duration must be numbers");
            }
            return {
              reps,
              weight,
              weightUnit: unit,
              durationSeconds: hasDuration ? (minutes ?? 0) * 60 + (seconds ?? 0) : null,
            };
          }),
        })),
      };

      const response = await fetch(workoutId ? `/api/workouts/${workoutId}` : "/api/workouts", {
        method: workoutId ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Could not save workout");
      }
      router.push(`/workouts/${data.id ?? workoutId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save workout");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Date</span>
            <input
              type="date"
              required
              value={performedOn}
              onChange={(event) => setPerformedOn(event.target.value)}
              className="field"
            />
          </label>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-[var(--muted)]">Weight unit</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["lb", "kg"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setUnit(option)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold uppercase ${
                    unit === option
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[#1a1408]"
                      : "border-[var(--line)] bg-[var(--bg)] text-[var(--text)]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Notes</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="How the session felt, gym, anything worth remembering"
            className="field min-h-24 resize-y"
          />
        </label>
      </section>

      {exercises.map((exercise, exerciseIndex) => (
        <section
          key={exerciseIndex}
          className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 sm:p-5"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <label className="block min-w-0 flex-1">
              <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
                Exercise {exerciseIndex + 1}
              </span>
              <input
                value={exercise.name}
                onChange={(event) => updateExercise(exerciseIndex, { name: event.target.value })}
                placeholder="Back squat"
                required
                className="field"
              />
            </label>
            {exercises.length > 1 ? (
              <button
                type="button"
                onClick={() =>
                  setExercises((current) => current.filter((_, i) => i !== exerciseIndex))
                }
                className="mt-7 rounded-xl px-3 py-2 text-sm text-[var(--danger)]"
              >
                Remove
              </button>
            ) : null}
          </div>

          <div className="space-y-3">
            {exercise.sets.map((set, setIndex) => (
              <div
                key={setIndex}
                className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3"
              >
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[var(--text)]">Set {setIndex + 1}</p>
                  {exercise.sets.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateExercise(exerciseIndex, {
                          sets: exercise.sets.filter((_, i) => i !== setIndex),
                        })
                      }
                      className="text-sm text-[var(--muted)]"
                    >
                      Remove set
                    </button>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <label className="block">
                    <span className="mb-1 block text-xs text-[var(--muted)]">Reps</span>
                    <input
                      inputMode="numeric"
                      value={set.reps}
                      onChange={(event) =>
                        updateSet(exerciseIndex, setIndex, { reps: event.target.value })
                      }
                      className="field"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[var(--muted)]">Weight ({unit})</span>
                    <input
                      inputMode="decimal"
                      value={set.weight}
                      onChange={(event) =>
                        updateSet(exerciseIndex, setIndex, { weight: event.target.value })
                      }
                      className="field"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[var(--muted)]">Min</span>
                    <input
                      inputMode="numeric"
                      value={set.durationMinutes}
                      onChange={(event) =>
                        updateSet(exerciseIndex, setIndex, { durationMinutes: event.target.value })
                      }
                      className="field"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[var(--muted)]">Sec</span>
                    <input
                      inputMode="numeric"
                      value={set.durationSeconds}
                      onChange={(event) =>
                        updateSet(exerciseIndex, setIndex, { durationSeconds: event.target.value })
                      }
                      className="field"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              updateExercise(exerciseIndex, { sets: [...exercise.sets, emptySet()] })
            }
            className="mt-3 w-full rounded-xl border border-dashed border-[var(--line)] px-3 py-2.5 text-sm font-medium text-[var(--text)]"
          >
            Add set
          </button>
        </section>
      ))}

      <button
        type="button"
        onClick={() => setExercises((current) => [...current, emptyExercise()])}
        className="w-full rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-4 py-3 text-sm font-semibold text-[var(--text)]"
      >
        Add exercise
      </button>

      {error ? (
        <p className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-3 flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-2xl bg-[var(--accent)] px-4 py-3.5 text-base font-semibold text-[#1a1408] disabled:opacity-60"
        >
          {saving ? "Saving…" : workoutId ? "Save changes" : "Save workout"}
        </button>
      </div>
    </form>
  );
}
