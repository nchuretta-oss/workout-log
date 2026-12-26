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
  exerciseNames: string[];
  setCount: number;
  updatedAt: string;
};

export type WorkoutDetail = {
  id: string;
  performedOn: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  exercises: WorkoutExercise[];
};
