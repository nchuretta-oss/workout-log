import {
  computePaceSeconds,
  isWorkoutSport,
  toMeters,
  type DistanceUnit,
  type WorkoutSport,
} from "./sports";
import type { WeightUnit, WorkoutInput } from "./types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_NOTES = 4000;
const MAX_EXERCISE_NAME = 120;
const MAX_EXERCISES = 40;
const MAX_SETS = 30;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

function asTrimmedString(value: unknown, field: string, max: number): string {
  if (typeof value !== "string") {
    throw new ValidationError(`${field} must be text`);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw new ValidationError(`${field} is too long`);
  }
  return trimmed;
}

function asOptionalNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
  integer: boolean,
): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) {
    throw new ValidationError(`${field} must be a number`);
  }
  if (integer && !Number.isInteger(number)) {
    throw new ValidationError(`${field} must be a whole number`);
  }
  if (number < min || number > max) {
    throw new ValidationError(`${field} is out of range`);
  }
  return number;
}

function asWeightUnit(value: unknown): WeightUnit {
  if (value === "kg" || value === "lb") return value;
  throw new ValidationError("Weight unit must be lb or kg");
}

function asDistanceUnit(value: unknown, sport: WorkoutSport): DistanceUnit {
  if (value === "m" || value === "km" || value === "mi" || value === "yd") return value;
  if (value === undefined || value === null || value === "") {
    return sport === "swim" ? "m" : "km";
  }
  throw new ValidationError("Distance unit must be m, km, mi, or yd");
}

function parseExercises(raw: unknown, required: boolean) {
  if (!Array.isArray(raw) || raw.length === 0) {
    if (required) throw new ValidationError("Add at least one exercise");
    return [];
  }
  if (raw.length > MAX_EXERCISES) {
    throw new ValidationError("Too many exercises");
  }

  return raw.map((exercise, exerciseIndex) => {
    if (!exercise || typeof exercise !== "object") {
      throw new ValidationError(`Exercise ${exerciseIndex + 1} is invalid`);
    }
    const row = exercise as Record<string, unknown>;
    const name = asTrimmedString(row.name, `Exercise ${exerciseIndex + 1} name`, MAX_EXERCISE_NAME);
    if (!name) {
      throw new ValidationError(`Exercise ${exerciseIndex + 1} needs a name`);
    }
    const exerciseNotes = asTrimmedString(row.notes ?? "", `Exercise ${exerciseIndex + 1} notes`, MAX_NOTES);
    if (!Array.isArray(row.sets) || row.sets.length === 0) {
      throw new ValidationError(`${name} needs at least one set`);
    }
    if (row.sets.length > MAX_SETS) {
      throw new ValidationError(`${name} has too many sets`);
    }
    const sets = row.sets.map((set, setIndex) => {
      if (!set || typeof set !== "object") {
        throw new ValidationError(`${name} set ${setIndex + 1} is invalid`);
      }
      const setRow = set as Record<string, unknown>;
      const reps = asOptionalNumber(setRow.reps, `${name} set ${setIndex + 1} reps`, 0, 9999, true);
      const weight = asOptionalNumber(setRow.weight, `${name} set ${setIndex + 1} weight`, 0, 9999, false);
      const durationSeconds = asOptionalNumber(
        setRow.durationSeconds,
        `${name} set ${setIndex + 1} duration`,
        0,
        86400,
        true,
      );
      if (reps === null && weight === null && durationSeconds === null) {
        throw new ValidationError(`${name} set ${setIndex + 1} needs reps, weight, or duration`);
      }
      return {
        reps,
        weight,
        weightUnit: asWeightUnit(setRow.weightUnit ?? "lb"),
        durationSeconds,
      };
    });
    return { name, notes: exerciseNotes, sets };
  });
}

export function parseWorkoutInput(body: unknown): WorkoutInput {
  if (!body || typeof body !== "object") {
    throw new ValidationError("Workout data is required");
  }
  const data = body as Record<string, unknown>;
  const performedOn = asTrimmedString(data.performedOn, "Date", 10);
  if (!DATE_RE.test(performedOn)) {
    throw new ValidationError("Date must be YYYY-MM-DD");
  }
  const notes = asTrimmedString(data.notes ?? "", "Notes", MAX_NOTES);
  const sport = isWorkoutSport(data.sport) ? data.sport : "strength";
  const distanceUnit = asDistanceUnit(data.distanceUnit, sport);
  const distanceValue = asOptionalNumber(data.distanceValue, "Distance", 0, 100000, false);
  const durationSeconds = asOptionalNumber(data.durationSeconds, "Duration", 0, 86400, true);
  let paceSeconds = asOptionalNumber(data.paceSeconds, "Pace", 0, 86400, true);
  const exercises = parseExercises(data.exercises ?? [], sport === "strength");

  if (sport !== "strength" && distanceValue === null && durationSeconds === null && exercises.length === 0) {
    throw new ValidationError("Add a distance, duration, or exercise for this session");
  }

  const distanceMeters = distanceValue === null ? null : toMeters(distanceValue, distanceUnit);
  if (paceSeconds === null) {
    paceSeconds = computePaceSeconds(sport, distanceMeters, durationSeconds);
  }

  return {
    performedOn,
    notes,
    sport,
    distanceValue,
    distanceUnit,
    durationSeconds,
    paceSeconds,
    exercises,
  };
}
