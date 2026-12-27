import { formatDuration } from "./format";
import {
  formatDistance,
  isWorkoutSport,
  toMeters,
  type DistanceUnit,
  type WorkoutSport,
} from "./sports";

export const STEP_KINDS = ["warmup", "work", "recovery", "cooldown"] as const;
export const INTENSITY_TYPES = ["pace", "heart_rate", "power", "effort"] as const;

export type StepKind = (typeof STEP_KINDS)[number];
export type IntensityType = (typeof INTENSITY_TYPES)[number];
export type StepMeasure = "duration" | "distance";

export type StructuredStep = {
  kind: StepKind;
  measure: StepMeasure;
  durationSeconds: number | null;
  distanceMeters: number | null;
  intensityType: IntensityType | null;
  intensityTarget: string;
  repeatCount: number;
  steps: StructuredStep[];
};

export type StructuredWorkoutInput = {
  title: string;
  sport: WorkoutSport;
  scheduledOn: string | null;
  notes: string;
  steps: StructuredStep[];
};

export type StructuredWorkout = StructuredWorkoutInput & {
  id: string;
  ownerId: string;
  plannedDurationSeconds: number;
  plannedDistanceMeters: number;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function stepKindLabel(kind: StepKind): string {
  if (kind === "warmup") return "Warmup";
  if (kind === "work") return "Work";
  if (kind === "recovery") return "Recovery";
  return "Cooldown";
}

export function intensityLabel(type: IntensityType | null): string {
  if (type === "pace") return "Pace";
  if (type === "heart_rate") return "Heart rate";
  if (type === "power") return "Power";
  if (type === "effort") return "Effort";
  return "Open";
}

function asKind(value: unknown): StepKind {
  if (value === "warmup" || value === "work" || value === "recovery" || value === "cooldown") {
    return value;
  }
  throw new Error("Each step needs a warmup, work, recovery, or cooldown type");
}

function asMeasure(value: unknown): StepMeasure {
  if (value === "distance") return "distance";
  return "duration";
}

function asIntensity(value: unknown): IntensityType | null {
  if (value === "pace" || value === "heart_rate" || value === "power" || value === "effort") {
    return value;
  }
  return null;
}

function asPositiveInt(value: unknown, field: string, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || number < 0 || number > max) {
    throw new Error(`${field} is out of range`);
  }
  return number;
}

export function parseStep(value: unknown, indexLabel: string, depth: number): StructuredStep {
  if (!value || typeof value !== "object") throw new Error(`${indexLabel} is invalid`);
  if (depth > 2) throw new Error("Repeat blocks cannot be nested that deeply");
  const row = value as Record<string, unknown>;
  const nested = Array.isArray(row.steps) ? row.steps : [];
  const repeatCount = asPositiveInt(row.repeatCount ?? 1, `${indexLabel} repeats`, 40) ?? 1;
  if (repeatCount < 1) throw new Error(`${indexLabel} needs at least one repeat`);

  if (nested.length > 0) {
    if (nested.length > 12) throw new Error("A repeat block has too many steps");
    return {
      kind: "work",
      measure: "duration",
      durationSeconds: null,
      distanceMeters: null,
      intensityType: null,
      intensityTarget: "",
      repeatCount,
      steps: nested.map((child, index) => parseStep(child, `${indexLabel}.${index + 1}`, depth + 1)),
    };
  }

  const measure = asMeasure(row.measure);
  const durationSeconds = asPositiveInt(row.durationSeconds, `${indexLabel} duration`, 86400);
  const distanceUnit: DistanceUnit =
    row.distanceUnit === "m" || row.distanceUnit === "km" || row.distanceUnit === "mi" || row.distanceUnit === "yd"
      ? row.distanceUnit
      : "m";
  const distanceValue =
    row.distanceValue === null || row.distanceValue === undefined || row.distanceValue === ""
      ? null
      : Number(row.distanceValue);
  if (distanceValue !== null && (!Number.isFinite(distanceValue) || distanceValue < 0)) {
    throw new Error(`${indexLabel} distance is invalid`);
  }
  let distanceMeters: number | null = null;
  if (distanceValue !== null) {
    distanceMeters = toMeters(distanceValue, distanceUnit);
  } else if (row.distanceMeters !== null && row.distanceMeters !== undefined && row.distanceMeters !== "") {
    const stored = typeof row.distanceMeters === "number" ? row.distanceMeters : Number(row.distanceMeters);
    if (!Number.isFinite(stored) || stored < 0 || stored > 1000000) {
      throw new Error(`${indexLabel} distance is invalid`);
    }
    distanceMeters = stored;
  }

  if (measure === "duration" && (durationSeconds === null || durationSeconds <= 0)) {
    throw new Error(`${indexLabel} needs a duration`);
  }
  if (measure === "distance" && (distanceMeters === null || distanceMeters <= 0)) {
    throw new Error(`${indexLabel} needs a distance`);
  }

  const intensityTarget =
    typeof row.intensityTarget === "string" ? row.intensityTarget.trim().slice(0, 40) : "";

  return {
    kind: asKind(row.kind),
    measure,
    durationSeconds,
    distanceMeters: distanceMeters === null ? null : Math.round(distanceMeters * 100) / 100,
    intensityType: asIntensity(row.intensityType),
    intensityTarget,
    repeatCount,
    steps: [],
  };
}

export function parseStructuredWorkoutInput(body: unknown): StructuredWorkoutInput {
  if (!body || typeof body !== "object") throw new Error("Workout data is required");
  const data = body as Record<string, unknown>;
  const title = typeof data.title === "string" ? data.title.trim() : "";
  if (!title) throw new Error("Title is required");
  if (title.length > 120) throw new Error("Title is too long");
  if (!isWorkoutSport(data.sport)) throw new Error("Choose a sport");
  const scheduledRaw = typeof data.scheduledOn === "string" ? data.scheduledOn.trim() : "";
  if (scheduledRaw && !DATE_RE.test(scheduledRaw)) throw new Error("Date must be YYYY-MM-DD");
  const notes = typeof data.notes === "string" ? data.notes.trim() : "";
  if (notes.length > 4000) throw new Error("Notes are too long");
  if (!Array.isArray(data.steps) || data.steps.length === 0) {
    throw new Error("Add at least one step");
  }
  if (data.steps.length > 40) throw new Error("Too many steps");
  return {
    title,
    sport: data.sport,
    scheduledOn: scheduledRaw || null,
    notes,
    steps: data.steps.map((step, index) => parseStep(step, `Step ${index + 1}`, 1)),
  };
}

export function plannedTotals(steps: StructuredStep[]): {
  durationSeconds: number;
  distanceMeters: number;
} {
  let durationSeconds = 0;
  let distanceMeters = 0;
  for (const step of steps) {
    const repeats = Math.max(1, step.repeatCount || 1);
    if (step.steps.length > 0) {
      const nested = plannedTotals(step.steps);
      durationSeconds += nested.durationSeconds * repeats;
      distanceMeters += nested.distanceMeters * repeats;
      continue;
    }
    durationSeconds += (step.durationSeconds ?? 0) * repeats;
    distanceMeters += (step.distanceMeters ?? 0) * repeats;
  }
  return { durationSeconds, distanceMeters };
}

export function describeStep(step: StructuredStep, sport: WorkoutSport): string {
  if (step.steps.length > 0) {
    return `Repeat ${step.repeatCount}×: ${step.steps.map((child) => describeStep(child, sport)).join(" / ")}`;
  }
  const amount =
    step.measure === "distance"
      ? formatDistance(step.distanceMeters, sport) ?? "distance"
      : formatDuration(step.durationSeconds ?? 0);
  const intensity =
    step.intensityType && step.intensityTarget
      ? ` · ${intensityLabel(step.intensityType)} ${step.intensityTarget}`
      : "";
  const repeat = step.repeatCount > 1 ? ` ×${step.repeatCount}` : "";
  return `${stepKindLabel(step.kind)} ${amount}${intensity}${repeat}`;
}

export function structureOutline(steps: StructuredStep[], sport: WorkoutSport): string {
  return steps.map((step) => describeStep(step, sport)).join("\n");
}


export function parseStoredSteps(value: unknown): StructuredStep[] {
  const raw = typeof value === "string" ? JSON.parse(value) : value;
  if (!Array.isArray(raw)) return [];
  return raw.map((step, index) => parseStep(step, `Step ${index + 1}`, 1));
}
