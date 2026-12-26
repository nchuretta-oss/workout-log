import { randomUUID } from "node:crypto";
import { sql, withTransaction, type QueryFn } from "./db";
import type {
  WeightUnit,
  WorkoutDetail,
  WorkoutInput,
  WorkoutSummary,
} from "./types";

type WorkoutRow = {
  id: string;
  performed_on: string;
  notes: string;
  created_at: string | Date;
  updated_at: string | Date;
};

type ExerciseRow = {
  id: string;
  name: string;
  notes: string;
  position: number;
};

type SetRow = {
  id: string;
  exercise_id: string;
  position: number;
  reps: number | null;
  weight: number | string | null;
  weight_unit: WeightUnit;
  duration_seconds: number | null;
};

function asIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDate(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function asWeight(value: number | string | null): number | null {
  if (value === null) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

async function insertExercises(
  query: QueryFn,
  workoutId: string,
  input: WorkoutInput,
): Promise<void> {
  for (const [exerciseIndex, exercise] of input.exercises.entries()) {
    const exerciseId = randomUUID();
    await query(
      `insert into workout_exercises (id, workout_id, name, position, notes)
       values ($1, $2, $3, $4, $5)`,
      [exerciseId, workoutId, exercise.name, exerciseIndex, exercise.notes],
    );
    for (const [setIndex, set] of exercise.sets.entries()) {
      await query(
        `insert into workout_sets
          (id, exercise_id, position, reps, weight, weight_unit, duration_seconds)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [
          randomUUID(),
          exerciseId,
          setIndex,
          set.reps,
          set.weight,
          set.weightUnit,
          set.durationSeconds,
        ],
      );
    }
  }
}

export async function listWorkouts(visitorId: string): Promise<WorkoutSummary[]> {
  const rows = await sql<
    WorkoutRow & { exercise_names: string | null; set_count: number | string }
  >(
    `select
        w.id,
        w.performed_on::text as performed_on,
        w.notes,
        w.created_at,
        w.updated_at,
        (
          select string_agg(e.name, ', ' order by e.position)
          from workout_exercises e
          where e.workout_id = w.id
        ) as exercise_names,
        (
          select count(*)
          from workout_sets s
          join workout_exercises e on e.id = s.exercise_id
          where e.workout_id = w.id
        ) as set_count
      from workouts w
      where w.visitor_id = $1
      order by w.performed_on desc, w.created_at desc`,
    [visitorId],
  );

  return rows.map((row) => ({
    id: row.id,
    performedOn: asDate(row.performed_on),
    notes: row.notes,
    exerciseNames: row.exercise_names ? row.exercise_names.split(", ") : [],
    setCount: Number(row.set_count) || 0,
    updatedAt: asIso(row.updated_at),
  }));
}

export async function getWorkout(
  visitorId: string,
  workoutId: string,
): Promise<WorkoutDetail | null> {
  const workouts = await sql<WorkoutRow>(
    `select id, performed_on::text as performed_on, notes, created_at, updated_at
     from workouts
     where id = $1 and visitor_id = $2`,
    [workoutId, visitorId],
  );
  const workout = workouts[0];
  if (!workout) return null;

  const exercises = await sql<ExerciseRow>(
    `select id, name, notes, position
     from workout_exercises
     where workout_id = $1
     order by position asc`,
    [workoutId],
  );
  const sets = await sql<SetRow>(
    `select s.id, s.exercise_id, s.position, s.reps, s.weight, s.weight_unit, s.duration_seconds
     from workout_sets s
     join workout_exercises e on e.id = s.exercise_id
     where e.workout_id = $1
     order by e.position asc, s.position asc`,
    [workoutId],
  );

  return {
    id: workout.id,
    performedOn: asDate(workout.performed_on),
    notes: workout.notes,
    createdAt: asIso(workout.created_at),
    updatedAt: asIso(workout.updated_at),
    exercises: exercises.map((exercise) => ({
      id: exercise.id,
      name: exercise.name,
      notes: exercise.notes,
      position: exercise.position,
      sets: sets
        .filter((set) => set.exercise_id === exercise.id)
        .map((set) => ({
          id: set.id,
          position: set.position,
          reps: set.reps,
          weight: asWeight(set.weight),
          weightUnit: set.weight_unit,
          durationSeconds: set.duration_seconds,
        })),
    })),
  };
}

export async function createWorkout(
  visitorId: string,
  input: WorkoutInput,
  userId?: string,
): Promise<string> {
  const workoutId = randomUUID();
  await withTransaction(async (query) => {
    await query(
      `insert into workouts (id, visitor_id, user_id, performed_on, notes)
       values ($1, $2, $3, $4, $5)`,
      [workoutId, visitorId, userId ?? null, input.performedOn, input.notes],
    );
    await insertExercises(query, workoutId, input);
  });
  return workoutId;
}

export async function updateWorkout(
  visitorId: string,
  workoutId: string,
  input: WorkoutInput,
): Promise<boolean> {
  return withTransaction(async (query) => {
    const existing = await query<{ id: string }>(
      `select id from workouts where id = $1 and visitor_id = $2`,
      [workoutId, visitorId],
    );
    if (!existing[0]) return false;

    await query(
      `update workouts
       set performed_on = $3, notes = $4, updated_at = now()
       where id = $1 and visitor_id = $2`,
      [workoutId, visitorId, input.performedOn, input.notes],
    );
    await query(`delete from workout_exercises where workout_id = $1`, [workoutId]);
    await insertExercises(query, workoutId, input);
    return true;
  });
}

export async function deleteWorkout(
  visitorId: string,
  workoutId: string,
): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `delete from workouts
     where id = $1 and visitor_id = $2
     returning id`,
    [workoutId, visitorId],
  );
  return Boolean(rows[0]);
}
