"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  WORKOUT_SPORTS,
  defaultDistanceUnit,
  distanceUnitsFor,
  paceUnitLabel,
  sportLabel,
  usesEnduranceFields,
  type DistanceUnit,
  type WorkoutSport,
} from "@/lib/sports";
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

function splitDuration(total: number | null): { hours: string; minutes: string; seconds: string } {
  if (total === null) return { hours: "", minutes: "", seconds: "" };
  return {
    hours: String(Math.floor(total / 3600)),
    minutes: String(Math.floor((total % 3600) / 60)),
    seconds: String(total % 60),
  };
}

function toDraft(input?: WorkoutInput): {
  performedOn: string;
  notes: string;
  unit: WeightUnit;
  sport: WorkoutSport;
  distanceValue: string;
  distanceUnit: DistanceUnit;
  durationHours: string;
  durationMinutes: string;
  durationSeconds: string;
  paceMinutes: string;
  paceSeconds: string;
  exercises: ExerciseDraft[];
} {
  if (!input) {
    return {
      performedOn: todayLocal(),
      notes: "",
      unit: "lb",
      sport: "strength",
      distanceValue: "",
      distanceUnit: "km",
      durationHours: "",
      durationMinutes: "",
      durationSeconds: "",
      paceMinutes: "",
      paceSeconds: "",
      exercises: [emptyExercise()],
    };
  }
  const unit = input.exercises[0]?.sets[0]?.weightUnit ?? "lb";
  const duration = splitDuration(input.durationSeconds);
  const pace = splitDuration(input.paceSeconds);
  return {
    performedOn: input.performedOn,
    notes: input.notes,
    unit,
    sport: input.sport,
    distanceValue: input.distanceValue === null ? "" : String(input.distanceValue),
    distanceUnit: input.distanceUnit,
    durationHours: duration.hours,
    durationMinutes: input.sport === "strength" ? "" : duration.minutes,
    durationSeconds: input.sport === "strength" ? "" : duration.seconds,
    paceMinutes: input.sport === "bike" ? "" : pace.minutes,
    paceSeconds: input.sport === "bike" && input.paceSeconds !== null ? String(input.paceSeconds / 10) : pace.seconds,
    exercises:
      input.exercises.length > 0
        ? input.exercises.map((exercise) => ({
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
          }))
        : input.sport === "strength"
          ? [emptyExercise()]
          : [],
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
  defaultSport,
}: {
  workoutId?: string;
  initial?: WorkoutInput;
  defaultSport?: WorkoutSport;
}) {
  const router = useRouter();
  const start = useMemo(() => {
    const draft = toDraft(initial);
    if (!initial && defaultSport) {
      return {
        ...draft,
        sport: defaultSport,
        distanceUnit: defaultDistanceUnit(defaultSport),
        exercises: defaultSport === "strength" ? draft.exercises : [],
      };
    }
    return draft;
  }, [initial, defaultSport]);
  const [performedOn, setPerformedOn] = useState(start.performedOn);
  const [notes, setNotes] = useState(start.notes);
  const [unit, setUnit] = useState<WeightUnit>(start.unit);
  const [sport, setSport] = useState<WorkoutSport>(start.sport);
  const [distanceValue, setDistanceValue] = useState(start.distanceValue);
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(start.distanceUnit);
  const [durationHours, setDurationHours] = useState(start.durationHours);
  const [durationMinutes, setDurationMinutes] = useState(start.durationMinutes);
  const [durationSeconds, setDurationSeconds] = useState(start.durationSeconds);
  const [paceMinutes, setPaceMinutes] = useState(start.paceMinutes);
  const [paceSeconds, setPaceSeconds] = useState(start.paceSeconds);
  const [exercises, setExercises] = useState<ExerciseDraft[]>(start.exercises);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const endurance = usesEnduranceFields(sport);

  function chooseSport(next: WorkoutSport) {
    setSport(next);
    setDistanceUnit(defaultDistanceUnit(next));
    if (next === "strength" && exercises.length === 0) {
      setExercises([emptyExercise()]);
    }
  }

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
      const hours = parseOptionalInt(durationHours);
      const minutes = parseOptionalInt(durationMinutes);
      const seconds = parseOptionalInt(durationSeconds);
      const paceMin = parseOptionalInt(paceMinutes);
      const paceSec = sport === "bike" ? (paceSeconds.trim() === "" ? null : Number(paceSeconds)) : parseOptionalInt(paceSeconds);
      const distance = distanceValue.trim() === "" ? null : Number(distanceValue);
      if (
        (hours !== null && !Number.isInteger(hours)) ||
        (minutes !== null && !Number.isInteger(minutes)) ||
        (seconds !== null && !Number.isInteger(seconds)) ||
        (paceMin !== null && !Number.isInteger(paceMin)) ||
        (sport !== "bike" && paceSec !== null && !Number.isInteger(paceSec)) ||
        (distance !== null && !Number.isFinite(distance))
      ) {
        throw new Error("Distance, duration, and pace must be numbers");
      }
      const hasDuration =
        durationHours.trim() !== "" || durationMinutes.trim() !== "" || durationSeconds.trim() !== "";
      const payload: WorkoutInput = {
        performedOn,
        notes,
        sport,
        distanceValue: distance,
        distanceUnit,
        durationSeconds: hasDuration ? (hours ?? 0) * 3600 + (minutes ?? 0) * 60 + (seconds ?? 0) : null,
        paceSeconds:
          sport === "bike"
            ? paceSec === null
              ? null
              : Math.round(paceSec * 10)
            : paceMinutes.trim() === "" && paceSeconds.trim() === ""
              ? null
              : (paceMin ?? 0) * 60 + (paceSec ?? 0),
        exercises: exercises
          .filter((exercise) => exercise.name.trim())
          .map((exercise) => ({
            name: exercise.name,
            notes: exercise.notes,
            sets: exercise.sets.map((set) => {
              const setMinutes = parseOptionalInt(set.durationMinutes);
              const setSeconds = parseOptionalInt(set.durationSeconds);
              const reps = parseOptionalInt(set.reps);
              const weight = set.weight.trim() === "" ? null : Number(set.weight);
              const hasSetDuration = set.durationMinutes.trim() !== "" || set.durationSeconds.trim() !== "";
              if (
                (reps !== null && !Number.isInteger(reps)) ||
                (weight !== null && !Number.isFinite(weight)) ||
                (setMinutes !== null && !Number.isInteger(setMinutes)) ||
                (setSeconds !== null && !Number.isInteger(setSeconds))
              ) {
                throw new Error("Reps, weight, and duration must be numbers");
              }
              return {
                reps,
                weight,
                weightUnit: unit,
                durationSeconds: hasSetDuration ? (setMinutes ?? 0) * 60 + (setSeconds ?? 0) : null,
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
      <section className="panel p-4 sm:p-5">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-[var(--muted)]">Sport</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {WORKOUT_SPORTS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => chooseSport(option)}
                className={`rounded-sm border px-3 py-2.5 text-sm font-semibold uppercase ${
                  sport === option
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border-[var(--line)] bg-[var(--bg)] text-[var(--text)]"
                }`}
              >
                {sportLabel(option)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
          {sport === "strength" ? (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-[var(--muted)]">Weight unit</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["lb", "kg"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setUnit(option)}
                    className={`rounded-sm border px-3 py-2.5 text-sm font-semibold uppercase ${
                      unit === option
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "border-[var(--line)] bg-[var(--bg)] text-[var(--text)]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
        </div>
        {endurance ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Distance</span>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input
                  inputMode="decimal"
                  value={distanceValue}
                  onChange={(event) => setDistanceValue(event.target.value)}
                  className="field"
                />
                <select
                  value={distanceUnit}
                  onChange={(event) => setDistanceUnit(event.target.value as DistanceUnit)}
                  className="field"
                >
                  {distanceUnitsFor(sport).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            <div>
              <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Duration</span>
              <div className="grid grid-cols-3 gap-2">
                <input
                  inputMode="numeric"
                  placeholder="Hr"
                  value={durationHours}
                  onChange={(event) => setDurationHours(event.target.value)}
                  className="field"
                />
                <input
                  inputMode="numeric"
                  placeholder="Min"
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(event.target.value)}
                  className="field"
                />
                <input
                  inputMode="numeric"
                  placeholder="Sec"
                  value={durationSeconds}
                  onChange={(event) => setDurationSeconds(event.target.value)}
                  className="field"
                />
              </div>
            </div>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
                Pace {paceUnitLabel(sport)} (optional, calculated if blank)
              </span>
              {sport === "bike" ? (
                <input
                  inputMode="decimal"
                  value={paceSeconds}
                  onChange={(event) => setPaceSeconds(event.target.value)}
                  placeholder="km/h"
                  className="field"
                />
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    inputMode="numeric"
                    placeholder="Min"
                    value={paceMinutes}
                    onChange={(event) => setPaceMinutes(event.target.value)}
                    className="field"
                  />
                  <input
                    inputMode="numeric"
                    placeholder="Sec"
                    value={paceSeconds}
                    onChange={(event) => setPaceSeconds(event.target.value)}
                    className="field"
                  />
                </div>
              )}
            </label>
          </div>
        ) : null}
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Notes</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="How the session felt, route, anything worth remembering"
            className="field min-h-24 resize-y"
          />
        </label>
      </section>

      {exercises.map((exercise, exerciseIndex) => (
        <section key={exerciseIndex} className="panel p-4 sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <label className="block min-w-0 flex-1">
              <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
                Exercise {exerciseIndex + 1}
              </span>
              <input
                value={exercise.name}
                onChange={(event) => updateExercise(exerciseIndex, { name: event.target.value })}
                placeholder={sport === "strength" ? "Back squat" : "Drill or extra set"}
                required={sport === "strength"}
                className="field"
              />
            </label>
            {exercises.length > 1 || sport !== "strength" ? (
              <button
                type="button"
                onClick={() =>
                  setExercises((current) => current.filter((_, i) => i !== exerciseIndex))
                }
                className="mt-7 px-3 py-2 text-sm text-[var(--danger)]"
              >
                Remove
              </button>
            ) : null}
          </div>

          <div className="space-y-3">
            {exercise.sets.map((set, setIndex) => (
              <div key={setIndex} className="rounded-sm border border-[var(--line)] bg-[var(--bg)] p-3">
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
            onClick={() => updateExercise(exerciseIndex, { sets: [...exercise.sets, emptySet()] })}
            className="mt-3 w-full rounded-sm border border-dashed border-[var(--line)] px-3 py-2.5 text-sm font-medium text-[var(--text)]"
          >
            Add set
          </button>
        </section>
      ))}

      <button
        type="button"
        onClick={() => setExercises((current) => [...current, emptyExercise()])}
        className="panel w-full px-4 py-3 text-sm font-semibold text-[var(--text)]"
      >
        {sport === "strength" ? "Add exercise" : "Add optional exercise"}
      </button>

      {error ? (
        <p className="rounded-sm border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <div className="sticky bottom-3 flex gap-2">
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving ? "Saving…" : workoutId ? "Save changes" : "Save workout"}
        </button>
      </div>
    </form>
  );
}
