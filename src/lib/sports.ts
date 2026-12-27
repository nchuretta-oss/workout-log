export const WORKOUT_SPORTS = ["swim", "bike", "run", "strength", "other"] as const;
export const PROGRAM_SPORTS = ["swim", "bike", "run", "strength", "triathlon", "other"] as const;

export type WorkoutSport = (typeof WORKOUT_SPORTS)[number];
export type ProgramSport = (typeof PROGRAM_SPORTS)[number];
export type DistanceUnit = "m" | "km" | "mi" | "yd";

export function isWorkoutSport(value: unknown): value is WorkoutSport {
  return typeof value === "string" && (WORKOUT_SPORTS as readonly string[]).includes(value);
}

export function isProgramSport(value: unknown): value is ProgramSport {
  return typeof value === "string" && (PROGRAM_SPORTS as readonly string[]).includes(value);
}

export function sportLabel(sport: WorkoutSport | ProgramSport): string {
  if (sport === "swim") return "Swim";
  if (sport === "bike") return "Bike";
  if (sport === "run") return "Run";
  if (sport === "strength") return "Strength";
  if (sport === "triathlon") return "Triathlon";
  return "Other";
}

export function defaultDistanceUnit(sport: WorkoutSport): DistanceUnit {
  return sport === "swim" ? "m" : "km";
}

export function distanceUnitsFor(sport: WorkoutSport): DistanceUnit[] {
  if (sport === "swim") return ["m", "yd"];
  if (sport === "strength") return ["km", "m"];
  return ["km", "mi"];
}

export function toMeters(value: number, unit: DistanceUnit): number {
  if (unit === "km") return value * 1000;
  if (unit === "mi") return value * 1609.344;
  if (unit === "yd") return value * 0.9144;
  return value;
}

export function fromMeters(meters: number, unit: DistanceUnit): number {
  if (unit === "km") return meters / 1000;
  if (unit === "mi") return meters / 1609.344;
  if (unit === "yd") return meters / 0.9144;
  return meters;
}

export function displayDistance(
  meters: number | null,
  sport: WorkoutSport,
): { value: number; unit: DistanceUnit } | null {
  if (meters === null) return null;
  const unit = defaultDistanceUnit(sport);
  const value = fromMeters(meters, unit);
  const rounded = unit === "m" || unit === "yd" ? Math.round(value) : Math.round(value * 100) / 100;
  return { value: rounded, unit };
}

export function formatDistance(meters: number | null, sport: WorkoutSport): string | null {
  const display = displayDistance(meters, sport);
  return display ? `${display.value} ${display.unit}` : null;
}

export function paceUnitLabel(sport: WorkoutSport): string {
  if (sport === "swim") return "/100m";
  if (sport === "bike") return "km/h";
  return "/km";
}

export function computePaceSeconds(
  sport: WorkoutSport,
  distanceMeters: number | null,
  durationSeconds: number | null,
): number | null {
  if (!distanceMeters || !durationSeconds || distanceMeters <= 0 || durationSeconds <= 0) {
    return null;
  }
  if (sport === "swim") {
    return Math.round(durationSeconds / (distanceMeters / 100));
  }
  if (sport === "bike") {
    const kmh = distanceMeters / 1000 / (durationSeconds / 3600);
    return Math.round(kmh * 10);
  }
  return Math.round(durationSeconds / (distanceMeters / 1000));
}

export function formatPace(sport: WorkoutSport, paceSeconds: number | null): string | null {
  if (paceSeconds === null) return null;
  if (sport === "bike") {
    return `${(paceSeconds / 10).toFixed(1)} km/h`;
  }
  const minutes = Math.floor(paceSeconds / 60);
  const seconds = paceSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")} ${paceUnitLabel(sport)}`;
}

export function usesEnduranceFields(sport: WorkoutSport): boolean {
  return sport !== "strength";
}
