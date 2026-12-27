"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDuration } from "@/lib/format";
import {
  WORKOUT_SPORTS,
  defaultDistanceUnit,
  distanceUnitsFor,
  formatDistance,
  sportLabel,
  type DistanceUnit,
  type WorkoutSport,
} from "@/lib/sports";
import {
  INTENSITY_TYPES,
  STEP_KINDS,
  intensityLabel,
  plannedTotals,
  stepKindLabel,
  type IntensityType,
  type StepKind,
  type StepMeasure,
  type StructuredStep,
  type StructuredWorkoutInput,
} from "@/lib/structure-plan";

type StepDraft = {
  kind: StepKind;
  measure: StepMeasure;
  durationMinutes: string;
  durationSeconds: string;
  distanceValue: string;
  distanceUnit: DistanceUnit;
  intensityType: IntensityType | "";
  intensityTarget: string;
  repeatCount: string;
  steps: StepDraft[];
};

function emptyStep(kind: StepKind, sport: WorkoutSport): StepDraft {
  return {
    kind,
    measure: "duration",
    durationMinutes: "",
    durationSeconds: "",
    distanceValue: "",
    distanceUnit: defaultDistanceUnit(sport),
    intensityType: "",
    intensityTarget: "",
    repeatCount: "1",
    steps: [],
  };
}

function emptyRepeat(): StepDraft {
  return {
    kind: "work",
    measure: "duration",
    durationMinutes: "",
    durationSeconds: "",
    distanceValue: "",
    distanceUnit: "km",
    intensityType: "",
    intensityTarget: "",
    repeatCount: "4",
    steps: [emptyStep("work", "bike"), emptyStep("recovery", "bike")],
  };
}

function fromStep(step: StructuredStep, sport: WorkoutSport): StepDraft {
  const unit = defaultDistanceUnit(sport);
  const distance =
    step.distanceMeters === null
      ? ""
      : String(
          unit === "m"
            ? Math.round(step.distanceMeters)
            : Math.round((step.distanceMeters / 1000) * 100) / 100,
        );
  return {
    kind: step.kind,
    measure: step.measure,
    durationMinutes: step.durationSeconds === null ? "" : String(Math.floor(step.durationSeconds / 60)),
    durationSeconds: step.durationSeconds === null ? "" : String(step.durationSeconds % 60),
    distanceValue: distance,
    distanceUnit: unit,
    intensityType: step.intensityType ?? "",
    intensityTarget: step.intensityTarget,
    repeatCount: String(step.repeatCount || 1),
    steps: step.steps.map((child) => fromStep(child, sport)),
  };
}

function toStep(draft: StepDraft): Record<string, unknown> {
  const minutes = draft.durationMinutes.trim() === "" ? 0 : Number(draft.durationMinutes);
  const seconds = draft.durationSeconds.trim() === "" ? 0 : Number(draft.durationSeconds);
  const hasDuration = draft.durationMinutes.trim() !== "" || draft.durationSeconds.trim() !== "";
  return {
    kind: draft.kind,
    measure: draft.measure,
    durationSeconds: hasDuration ? minutes * 60 + seconds : null,
    distanceValue: draft.distanceValue.trim() === "" ? null : Number(draft.distanceValue),
    distanceUnit: draft.distanceUnit,
    intensityType: draft.intensityType || null,
    intensityTarget: draft.intensityTarget,
    repeatCount: Number(draft.repeatCount || 1),
    steps: draft.steps.map(toStep),
  };
}

function draftTotalsAsSteps(steps: StepDraft[]): StructuredStep[] {
  return steps.map((step) => {
    const minutes = Number(step.durationMinutes || 0);
    const seconds = Number(step.durationSeconds || 0);
    return {
      kind: step.kind,
      measure: step.measure,
      durationSeconds: step.steps.length > 0 ? null : minutes * 60 + seconds,
      distanceMeters:
        step.steps.length === 0 && step.measure === "distance" && step.distanceValue
          ? Number(step.distanceValue) *
            (step.distanceUnit === "km" ? 1000 : step.distanceUnit === "mi" ? 1609.344 : step.distanceUnit === "yd" ? 0.9144 : 1)
          : null,
      intensityType: null,
      intensityTarget: "",
      repeatCount: Number(step.repeatCount || 1),
      steps: draftTotalsAsSteps(step.steps),
    };
  });
}

export function StructuredWorkoutForm({
  workoutId,
  initial,
}: {
  workoutId?: string;
  initial?: StructuredWorkoutInput;
}) {
  const router = useRouter();
  const startSport = initial?.sport ?? "bike";
  const [title, setTitle] = useState(initial?.title ?? "");
  const [sport, setSport] = useState<WorkoutSport>(startSport);
  const [scheduleMode, setScheduleMode] = useState<"library" | "date">(
    initial?.scheduledOn ? "date" : "library",
  );
  const [scheduledOn, setScheduledOn] = useState(initial?.scheduledOn ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [steps, setSteps] = useState<StepDraft[]>(
    initial?.steps.map((step) => fromStep(step, startSport)) ?? [
      emptyStep("warmup", startSport),
      emptyRepeat(),
      emptyStep("cooldown", startSport),
    ],
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => plannedTotals(draftTotalsAsSteps(steps)), [steps]);

  function updateStep(index: number, patch: Partial<StepDraft>, parent?: number) {
    setSteps((current) =>
      current.map((step, i) => {
        if (parent === undefined) return i === index ? { ...step, ...patch } : step;
        if (i !== parent) return step;
        return {
          ...step,
          steps: step.steps.map((child, j) => (j === index ? { ...child, ...patch } : child)),
        };
      }),
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(workoutId ? `/api/builder/${workoutId}` : "/api/builder", {
        method: workoutId ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          sport,
          scheduledOn: scheduleMode === "date" ? scheduledOn : null,
          notes,
          steps: steps.map(toStep),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save workout");
      router.push(`/builder/${data.id ?? workoutId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save workout");
    } finally {
      setBusy(false);
    }
  }

  function renderStep(step: StepDraft, index: number, parent?: number) {
    const nested = step.steps.length > 0;
    return (
      <section key={`${parent ?? "root"}-${index}`} className="panel p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <p className="kicker">{nested ? `Repeat block ${index + 1}` : `Step ${index + 1}`}</p>
          <button
            type="button"
            onClick={() =>
              setSteps((current) =>
                parent === undefined
                  ? current.filter((_, i) => i !== index)
                  : current.map((item, i) =>
                      i === parent ? { ...item, steps: item.steps.filter((_, j) => j !== index) } : item,
                    ),
              )
            }
            className="text-sm text-[var(--danger)]"
          >
            Remove
          </button>
        </div>
        {nested ? (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Repeat count</span>
              <input
                inputMode="numeric"
                value={step.repeatCount}
                onChange={(event) => updateStep(index, { repeatCount: event.target.value }, parent)}
                className="field"
              />
            </label>
            {step.steps.map((child, childIndex) => renderStep(child, childIndex, index))}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  updateStep(index, { steps: [...step.steps, emptyStep("work", sport)] }, parent)
                }
                className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase"
              >
                Add work
              </button>
              <button
                type="button"
                onClick={() =>
                  updateStep(index, { steps: [...step.steps, emptyStep("recovery", sport)] }, parent)
                }
                className="rounded-sm border border-[var(--line)] px-3 py-2 text-sm font-semibold uppercase"
              >
                Add recovery
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Step type</span>
                <select
                  value={step.kind}
                  onChange={(event) => updateStep(index, { kind: event.target.value as StepKind }, parent)}
                  className="field"
                >
                  {STEP_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {stepKindLabel(kind)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Measure</span>
                <select
                  value={step.measure}
                  onChange={(event) =>
                    updateStep(index, { measure: event.target.value as StepMeasure }, parent)
                  }
                  className="field"
                >
                  <option value="duration">Duration</option>
                  <option value="distance">Distance</option>
                </select>
              </label>
            </div>
            {step.measure === "duration" ? (
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Minutes</span>
                  <input
                    inputMode="numeric"
                    value={step.durationMinutes}
                    onChange={(event) => updateStep(index, { durationMinutes: event.target.value }, parent)}
                    className="field"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Seconds</span>
                  <input
                    inputMode="numeric"
                    value={step.durationSeconds}
                    onChange={(event) => updateStep(index, { durationSeconds: event.target.value }, parent)}
                    className="field"
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input
                  inputMode="decimal"
                  value={step.distanceValue}
                  onChange={(event) => updateStep(index, { distanceValue: event.target.value }, parent)}
                  className="field"
                />
                <select
                  value={step.distanceUnit}
                  onChange={(event) =>
                    updateStep(index, { distanceUnit: event.target.value as DistanceUnit }, parent)
                  }
                  className="field"
                >
                  {distanceUnitsFor(sport).map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Intensity</span>
                <select
                  value={step.intensityType}
                  onChange={(event) =>
                    updateStep(index, { intensityType: event.target.value as IntensityType | "" }, parent)
                  }
                  className="field"
                >
                  <option value="">Open</option>
                  {INTENSITY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {intensityLabel(type)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Target</span>
                <input
                  value={step.intensityTarget}
                  onChange={(event) => updateStep(index, { intensityTarget: event.target.value }, parent)}
                  placeholder="Z3, 220 W, 5:00 /km, steady"
                  className="field"
                />
              </label>
            </div>
            {parent === undefined ? (
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Repeat this step</span>
                <input
                  inputMode="numeric"
                  value={step.repeatCount}
                  onChange={(event) => updateStep(index, { repeatCount: event.target.value }, parent)}
                  className="field"
                />
              </label>
            ) : null}
          </div>
        )}
      </section>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <section className="panel space-y-4 p-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Title</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} required className="field" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Sport</span>
          <select
            value={sport}
            onChange={(event) => setSport(event.target.value as WorkoutSport)}
            className="field"
          >
            {WORKOUT_SPORTS.map((option) => (
              <option key={option} value={option}>
                {sportLabel(option)}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-[var(--muted)]">Schedule</legend>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setScheduleMode("library")}
              className={`rounded-sm border px-3 py-2.5 text-sm font-semibold uppercase ${
                scheduleMode === "library"
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border-[var(--line)]"
              }`}
            >
              Library
            </button>
            <button
              type="button"
              onClick={() => setScheduleMode("date")}
              className={`rounded-sm border px-3 py-2.5 text-sm font-semibold uppercase ${
                scheduleMode === "date"
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border-[var(--line)]"
              }`}
            >
              Date
            </button>
          </div>
        </fieldset>
        {scheduleMode === "date" ? (
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Date</span>
            <input
              type="date"
              required
              value={scheduledOn}
              onChange={(event) => setScheduledOn(event.target.value)}
              className="field"
            />
          </label>
        ) : null}
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--muted)]">Notes</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            className="field min-h-24"
          />
        </label>
        <p className="text-sm text-[var(--muted)]">
          Planned total:{" "}
          {[
            totals.durationSeconds > 0 ? formatDuration(totals.durationSeconds) : null,
            totals.distanceMeters > 0 ? formatDistance(totals.distanceMeters, sport) : null,
          ]
            .filter(Boolean)
            .join(" · ") || "Add step duration or distance"}
        </p>
      </section>

      {steps.map((step, index) => renderStep(step, index))}

      <div className="grid gap-2 sm:grid-cols-2">
        {STEP_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => setSteps((current) => [...current, emptyStep(kind, sport)])}
            className="panel px-3 py-3 text-sm font-semibold uppercase"
          >
            Add {stepKindLabel(kind)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setSteps((current) => [...current, emptyRepeat()])}
          className="panel px-3 py-3 text-sm font-semibold uppercase sm:col-span-2"
        >
          Add repeat block
        </button>
      </div>

      {error ? (
        <p className="rounded-sm border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Saving…" : workoutId ? "Save changes" : "Save structured workout"}
      </button>
    </form>
  );
}
