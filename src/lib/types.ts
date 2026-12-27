import type { DistanceUnit, WorkoutSport } from "./sports";

export type WeightUnit = "lb" | "kg";

export type WorkoutSetInput = {
  reps: number | null;
  weight: number | null;
  weightUnit: WeightUnit;
  durationSeconds: number | null;
};

export type WorkoutExerciseInput = {
  name: string;
  notes: string;
  sets: WorkoutSetInput[];
};

export type WorkoutInput = {
  performedOn: string;
  notes: string;
  sport: WorkoutSport;
  distanceValue: number | null;
  distanceUnit: DistanceUnit;
  durationSeconds: number | null;
  paceSeconds: number | null;
  exercises: WorkoutExerciseInput[];
};

export type WorkoutSet = WorkoutSetInput & {
  id: string;
  position: number;
};

export type WorkoutExercise = {
  id: string;
  name: string;
  notes: string;
  position: number;
  sets: WorkoutSet[];
};

export type WorkoutSummary = {
  id: string;
  performedOn: string;
  notes: string;
  sport: WorkoutSport;
  distanceMeters: number | null;
  durationSeconds: number | null;
  paceSeconds: number | null;
  exerciseNames: string[];
  setCount: number;
  updatedAt: string;
};

export type WorkoutDetail = {
  id: string;
  performedOn: string;
  notes: string;
  sport: WorkoutSport;
  distanceMeters: number | null;
  durationSeconds: number | null;
  paceSeconds: number | null;
  createdAt: string;
  updatedAt: string;
  exercises: WorkoutExercise[];
};
