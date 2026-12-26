import { sql } from "./db";
import type { WeightUnit } from "./types";

export type SessionPoint = {
  date: string;
  sessions: number;
  volume: number;
  durationSeconds: number;
  topWeight: number | null;
};

export type TrainingMetrics = {
  sessionCount: number;
  setCount: number;
  totalVolume: number;
  totalDurationSeconds: number;
  weightUnit: WeightUnit;
  trendLabel: string;
  trendUnit: string;
  sessions: SessionPoint[];
  trend: { date: string; value: number }[];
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
  let weightSets = 0;
  let weightUnit: WeightUnit = "lb";

  for (const row of rows) {
    const date = String(row.performed_on).slice(0, 10);
    const point =
      byDate.get(date) ??
      ({
        date,
        sessions: 0,
        volume: 0,
        durationSeconds: 0,
        topWeight: null,
        workoutIds: new Set<string>(),
      } as SessionPoint & { workoutIds: Set<string> });
    point.workoutIds.add(row.workout_id);
    setCount += 1;

    const weight = asNumber(row.weight);
    const reps = row.reps;
    if (weight !== null) {
      weightSets += 1;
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
    byDate.set(date, point);
  }

  const sessions = [...byDate.values()].map((point) => ({
    date: point.date,
    sessions: point.workoutIds.size,
    volume: Math.round(point.volume),
    durationSeconds: point.durationSeconds,
    topWeight: point.topWeight,
  }));

  const useWeight = weightSets > 0;
  const trend = sessions
    .map((point) => ({
      date: point.date,
      value: useWeight ? point.topWeight ?? 0 : Math.round(point.durationSeconds / 60),
    }))
    .filter((point) => point.value > 0);

  return {
    sessionCount: new Set(rows.map((row) => row.workout_id)).size,
    setCount,
    totalVolume: Math.round(totalVolume),
    totalDurationSeconds,
    weightUnit,
    trendLabel: useWeight ? "Top weight" : "Duration",
    trendUnit: useWeight ? weightUnit : "min",
    sessions,
    trend,
  };
}
