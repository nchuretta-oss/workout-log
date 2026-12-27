import { sql } from "./db";
import type { WeightUnit } from "./types";

export type SessionPoint = {
  date: string;
  sessions: number;
  volume: number;
  durationSeconds: number;
  distanceMeters: number;
  topWeight: number | null;
};

export type TrainingMetrics = {
  sessionCount: number;
  setCount: number;
  totalVolume: number;
  totalDurationSeconds: number;
  totalDistanceMeters: number;
  weightUnit: WeightUnit;
  sessions: SessionPoint[];
  weightTrend: { date: string; value: number }[];
  distanceTrend: { date: string; value: number }[];
  durationTrend: { date: string; value: number }[];
};

type WorkoutMetricRow = {
  id: string;
  performed_on: string;
  duration_seconds: number | null;
  distance_meters: number | string | null;
};

type SetMetricRow = {
  performed_on: string;
  workout_id: string;
  reps: number | null;
  weight: number | string | null;
  weight_unit: WeightUnit;
  duration_seconds: number | null;
};

function asNumber(value: number | string | null): number | null {
  if (value === null) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

export async function getTrainingMetrics(visitorId: string): Promise<TrainingMetrics> {
  const workouts = await sql<WorkoutMetricRow>(
    `select id, performed_on::text as performed_on, duration_seconds, distance_meters
     from workouts
     where visitor_id = $1
     order by performed_on asc, created_at asc`,
    [visitorId],
  );
  const rows = await sql<SetMetricRow>(
    `select
        w.performed_on::text as performed_on,
        w.id as workout_id,
        s.reps,
        s.weight,
        s.weight_unit,
        s.duration_seconds
     from workouts w
     join workout_exercises e on e.workout_id = w.id
     join workout_sets s on s.exercise_id = e.id
     where w.visitor_id = $1
     order by w.performed_on asc, w.created_at asc`,
    [visitorId],
  );

  const byDate = new Map<string, SessionPoint & { workoutIds: Set<string> }>();
  let setCount = 0;
  let totalVolume = 0;
  let totalDurationSeconds = 0;
  let totalDistanceMeters = 0;
  let weightUnit: WeightUnit = "lb";

  function pointFor(date: string) {
    const existing = byDate.get(date);
    if (existing) return existing;
    const created = {
      date,
      sessions: 0,
      volume: 0,
      durationSeconds: 0,
      distanceMeters: 0,
      topWeight: null,
      workoutIds: new Set<string>(),
    } as SessionPoint & { workoutIds: Set<string> };
    byDate.set(date, created);
    return created;
  }

  for (const workout of workouts) {
    const date = String(workout.performed_on).slice(0, 10);
    const point = pointFor(date);
    point.workoutIds.add(workout.id);
    if (workout.duration_seconds) {
      point.durationSeconds += workout.duration_seconds;
      totalDurationSeconds += workout.duration_seconds;
    }
    const distance = asNumber(workout.distance_meters);
    if (distance) {
      point.distanceMeters += distance;
      totalDistanceMeters += distance;
    }
  }

  for (const row of rows) {
    const date = String(row.performed_on).slice(0, 10);
    const point = pointFor(date);
    point.workoutIds.add(row.workout_id);
    setCount += 1;

    const weight = asNumber(row.weight);
    const reps = row.reps;
    if (weight !== null) {
      weightUnit = row.weight_unit;
      point.topWeight = point.topWeight === null ? weight : Math.max(point.topWeight, weight);
      if (reps !== null) {
        const volume = reps * weight;
        point.volume += volume;
        totalVolume += volume;
      }
    }
    if (row.duration_seconds !== null) {
      point.durationSeconds += row.duration_seconds;
      totalDurationSeconds += row.duration_seconds;
    }
  }

  const sessions = [...byDate.values()].map((point) => ({
    date: point.date,
    sessions: point.workoutIds.size,
    volume: Math.round(point.volume),
    durationSeconds: point.durationSeconds,
    distanceMeters: Math.round(point.distanceMeters),
    topWeight: point.topWeight,
  }));

  const weightTrend = sessions
    .map((point) => ({ date: point.date, value: point.topWeight ?? 0 }))
    .filter((point) => point.value > 0);
  const distanceTrend = sessions
    .map((point) => ({
      date: point.date,
      value: Math.round((point.distanceMeters / 1000) * 100) / 100,
    }))
    .filter((point) => point.value > 0);
  const durationTrend = sessions
    .map((point) => ({
      date: point.date,
      value: Math.round(point.durationSeconds / 60),
    }))
    .filter((point) => point.value > 0);

  return {
    sessionCount: workouts.length,
    setCount,
    totalVolume: Math.round(totalVolume),
    totalDurationSeconds,
    totalDistanceMeters: Math.round(totalDistanceMeters),
    weightUnit,
    sessions,
    weightTrend,
    distanceTrend,
    durationTrend,
  };
}
