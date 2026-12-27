import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { isWorkoutSport } from "./sports";
import {
  parseStoredSteps,
  plannedTotals,
  type StructuredWorkout,
  type StructuredWorkoutInput,
} from "./structure-plan";

export {
  INTENSITY_TYPES,
  STEP_KINDS,
  describeStep,
  intensityLabel,
  parseStructuredWorkoutInput,
  plannedTotals,
  stepKindLabel,
  structureOutline,
} from "./structure-plan";
export type {
  IntensityType,
  StepKind,
  StepMeasure,
  StructuredStep,
  StructuredWorkout,
  StructuredWorkoutInput,
} from "./structure-plan";

function mapWorkout(row: {
  id: string;
  owner_id: string;
  title: string;
  sport: string;
  scheduled_on: string | Date | null;
  notes: string;
  steps: unknown;
}): StructuredWorkout {
  const steps = parseStoredSteps(row.steps);
  const totals = plannedTotals(steps);
  const scheduled =
    row.scheduled_on instanceof Date
      ? row.scheduled_on.toISOString().slice(0, 10)
      : row.scheduled_on
        ? String(row.scheduled_on).slice(0, 10)
        : null;
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    sport: isWorkoutSport(row.sport) ? row.sport : "other",
    scheduledOn: scheduled,
    notes: row.notes,
    steps,
    plannedDurationSeconds: totals.durationSeconds,
    plannedDistanceMeters: totals.distanceMeters,
  };
}

export async function listStructuredWorkouts(ownerId: string): Promise<StructuredWorkout[]> {
  const rows = await sql<{
    id: string;
    owner_id: string;
    title: string;
    sport: string;
    scheduled_on: string | Date | null;
    notes: string;
    steps: unknown;
  }>(
    `select id, owner_id, title, sport, scheduled_on::text as scheduled_on, notes, steps
     from structured_workouts
     where owner_id = $1
     order by scheduled_on desc nulls last, updated_at desc`,
    [ownerId],
  );
  return rows.map(mapWorkout);
}

export async function getStructuredWorkout(
  ownerId: string,
  workoutId: string,
): Promise<StructuredWorkout | null> {
  const rows = await sql<{
    id: string;
    owner_id: string;
    title: string;
    sport: string;
    scheduled_on: string | Date | null;
    notes: string;
    steps: unknown;
  }>(
    `select id, owner_id, title, sport, scheduled_on::text as scheduled_on, notes, steps
     from structured_workouts
     where id = $1 and owner_id = $2`,
    [workoutId, ownerId],
  );
  return rows[0] ? mapWorkout(rows[0]) : null;
}

export async function createStructuredWorkout(
  ownerId: string,
  input: StructuredWorkoutInput,
): Promise<string> {
  const id = randomUUID();
  await sql(
    `insert into structured_workouts (id, owner_id, title, sport, scheduled_on, notes, steps)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [id, ownerId, input.title, input.sport, input.scheduledOn, input.notes, JSON.stringify(input.steps)],
  );
  return id;
}

export async function updateStructuredWorkout(
  ownerId: string,
  workoutId: string,
  input: StructuredWorkoutInput,
): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `update structured_workouts
     set title = $3, sport = $4, scheduled_on = $5, notes = $6, steps = $7::jsonb, updated_at = now()
     where id = $1 and owner_id = $2
     returning id`,
    [workoutId, ownerId, input.title, input.sport, input.scheduledOn, input.notes, JSON.stringify(input.steps)],
  );
  return Boolean(rows[0]);
}

export async function deleteStructuredWorkout(ownerId: string, workoutId: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `delete from structured_workouts where id = $1 and owner_id = $2 returning id`,
    [workoutId, ownerId],
  );
  return Boolean(rows[0]);
}
