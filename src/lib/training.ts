import { randomUUID } from "node:crypto";
import { sql, withTransaction } from "./db";
import { isProgramSport, isWorkoutSport, type ProgramSport, type WorkoutSport } from "./sports";
import { parseStructuredWorkoutInput, parseStoredSteps, type StructuredStep } from "./structure-plan";

export type ProgramWorkoutInput = {
  title: string;
  notes: string;
  sport: WorkoutSport;
  structuredWorkoutId: string | null;
  steps: StructuredStep[];
};

export type ProgramInput = {
  title: string;
  description: string;
  sport: ProgramSport;
  workouts: ProgramWorkoutInput[];
};

export type CourseLessonInput = {
  title: string;
  body: string;
};

export type CourseInput = {
  title: string;
  description: string;
  lessons: CourseLessonInput[];
};

export type ProgramSummary = {
  id: string;
  title: string;
  description: string;
  sport: ProgramSport;
  workoutCount: number;
  following: boolean;
};

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  lessonCount: number;
};

export type ProgramDetail = ProgramInput & { id: string; following: boolean };
export type CourseDetail = CourseInput & { id: string };

function requireTitle(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  const title = value.trim();
  if (title.length > 120) throw new Error(`${field} is too long`);
  return title;
}

function optionalText(value: unknown, field: string, max: number): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new Error(`${field} must be text`);
  const text = value.trim();
  if (text.length > max) throw new Error(`${field} is too long`);
  return text;
}

function asProgramSport(value: unknown): ProgramSport {
  return isProgramSport(value) ? value : "strength";
}

function asWorkoutSport(value: unknown): WorkoutSport {
  return isWorkoutSport(value) ? value : "strength";
}

export function parseProgramInput(body: unknown): ProgramInput {
  if (!body || typeof body !== "object") throw new Error("Program data is required");
  const data = body as Record<string, unknown>;
  const workoutsRaw = Array.isArray(data.workouts) ? data.workouts : [];
  if (workoutsRaw.length > 40) throw new Error("Too many program workouts");
  return {
    title: requireTitle(data.title, "Program title"),
    description: optionalText(data.description, "Program description", 4000),
    sport: asProgramSport(data.sport),
    workouts: workoutsRaw.map((item, index) => {
      if (!item || typeof item !== "object") throw new Error(`Workout ${index + 1} is invalid`);
      const row = item as Record<string, unknown>;
      const steps =
        Array.isArray(row.steps) && row.steps.length > 0
          ? parseStructuredWorkoutInput({
              title: typeof row.title === "string" && row.title.trim() ? row.title : `Workout ${index + 1}`,
              sport: asWorkoutSport(row.sport),
              notes: "",
              steps: row.steps,
            }).steps
          : [];
      return {
        title: requireTitle(row.title, `Workout ${index + 1} title`),
        notes: optionalText(row.notes, `Workout ${index + 1} notes`, 4000),
        sport: asWorkoutSport(row.sport),
        structuredWorkoutId:
          typeof row.structuredWorkoutId === "string" && row.structuredWorkoutId
            ? row.structuredWorkoutId
            : null,
        steps,
      };
    }),
  };
}

export function parseCourseInput(body: unknown): CourseInput {
  if (!body || typeof body !== "object") throw new Error("Course data is required");
  const data = body as Record<string, unknown>;
  const lessonsRaw = Array.isArray(data.lessons) ? data.lessons : [];
  if (lessonsRaw.length > 40) throw new Error("Too many lessons");
  return {
    title: requireTitle(data.title, "Course title"),
    description: optionalText(data.description, "Course description", 4000),
    lessons: lessonsRaw.map((item, index) => {
      if (!item || typeof item !== "object") throw new Error(`Lesson ${index + 1} is invalid`);
      const row = item as Record<string, unknown>;
      return {
        title: requireTitle(row.title, `Lesson ${index + 1} title`),
        body: optionalText(row.body, `Lesson ${index + 1} body`, 8000),
      };
    }),
  };
}

function mapProgramSummary(row: {
  id: string;
  title: string;
  description: string;
  sport: string;
  workout_count: number | string;
  following?: boolean | string | number | null;
}): ProgramSummary {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sport: asProgramSport(row.sport),
    workoutCount: Number(row.workout_count) || 0,
    following: Boolean(row.following),
  };
}

export async function listPrograms(userId: string): Promise<ProgramSummary[]> {
  const rows = await sql<{
    id: string;
    title: string;
    description: string;
    sport: string;
    workout_count: number | string;
  }>(
    `select p.id, p.title, p.description, p.sport,
            (select count(*) from program_workouts w where w.program_id = p.id) as workout_count
     from programs p
     where p.created_by = $1
     order by p.updated_at desc`,
    [userId],
  );
  return rows.map((row) => mapProgramSummary(row));
}

export async function listPublishedPrograms(userId: string): Promise<ProgramSummary[]> {
  const rows = await sql<{
    id: string;
    title: string;
    description: string;
    sport: string;
    workout_count: number | string;
    following: boolean;
  }>(
    `select p.id, p.title, p.description, p.sport,
            (select count(*) from program_workouts w where w.program_id = p.id) as workout_count,
            exists(
              select 1 from program_follows f
              where f.program_id = p.id and f.user_id = $1
            ) as following
     from programs p
     join users u on u.id = p.created_by
     where u.role in ('developer', 'coach')
     order by p.updated_at desc`,
    [userId],
  );
  return rows.map((row) => mapProgramSummary(row));
}

export async function listFollowedPrograms(userId: string): Promise<ProgramSummary[]> {
  const programs = await listPublishedPrograms(userId);
  return programs.filter((program) => program.following);
}

export async function getProgram(userId: string, programId: string): Promise<ProgramDetail | null> {
  return getVisibleProgram(userId, programId, true);
}

export async function getVisibleProgram(
  userId: string,
  programId: string,
  ownerOnly = false,
): Promise<ProgramDetail | null> {
  const programs = await sql<{
    id: string;
    title: string;
    description: string;
    sport: string;
    created_by: string;
    following: boolean;
  }>(
    `select p.id, p.title, p.description, p.sport, p.created_by,
            exists(
              select 1 from program_follows f
              where f.program_id = p.id and f.user_id = $2
            ) as following
     from programs p
     join users u on u.id = p.created_by
     where p.id = $1 and ($3::boolean = false or p.created_by = $2)
       and (p.created_by = $2 or u.role in ('developer', 'coach'))`,
    [programId, userId, ownerOnly],
  );
  const program = programs[0];
  if (!program) return null;
  const workouts = await sql<{
    title: string;
    notes: string;
    sport: string;
    structured_workout_id: string | null;
    steps: unknown;
  }>(
    `select title, notes, sport, structured_workout_id, steps
     from program_workouts where program_id = $1 order by position asc`,
    [programId],
  );
  return {
    id: program.id,
    title: program.title,
    description: program.description,
    sport: asProgramSport(program.sport),
    following: Boolean(program.following),
    workouts: workouts.map((workout) => ({
      title: workout.title,
      notes: workout.notes,
      sport: asWorkoutSport(workout.sport),
      structuredWorkoutId: workout.structured_workout_id,
      steps: parseStoredSteps(workout.steps),
    })),
  };
}

export async function createProgram(userId: string, input: ProgramInput): Promise<string> {
  const programId = randomUUID();
  const { getStructuredWorkout } = await import("./structure");
  const resolved: ProgramWorkoutInput[] = [];
  for (const [index, workout] of input.workouts.entries()) {
    let steps = workout.steps ?? [];
    let title = workout.title;
    let sport = workout.sport;
    const structuredId = workout.structuredWorkoutId;
    if (structuredId) {
      const structured = await getStructuredWorkout(userId, structuredId);
      if (!structured) throw new Error(`Workout ${index + 1} is not in your builder library`);
      steps = structured.steps;
      title = title || structured.title;
      sport = structured.sport;
    }
    resolved.push({ ...workout, title, sport, structuredWorkoutId: structuredId, steps });
  }
  await withTransaction(async (query) => {
    await query(
      `insert into programs (id, created_by, title, description, sport) values ($1, $2, $3, $4, $5)`,
      [programId, userId, input.title, input.description, input.sport],
    );
    for (const [index, workout] of resolved.entries()) {
      const steps = workout.steps ?? [];
      const title = workout.title;
      const sport = workout.sport;
      const structuredId = workout.structuredWorkoutId;
      await query(
        `insert into program_workouts
          (id, program_id, position, title, notes, sport, structured_workout_id, steps)
         values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
        [
          randomUUID(),
          programId,
          index,
          title,
          workout.notes,
          sport,
          structuredId,
          JSON.stringify(steps),
        ],
      );
    }
  });
  return programId;
}

export async function followProgram(userId: string, programId: string): Promise<boolean> {
  const program = await getVisibleProgram(userId, programId);
  if (!program) return false;
  await sql(
    `insert into program_follows (user_id, program_id)
     values ($1, $2)
     on conflict (user_id, program_id) do nothing`,
    [userId, programId],
  );
  return true;
}

export async function unfollowProgram(userId: string, programId: string): Promise<void> {
  await sql(`delete from program_follows where user_id = $1 and program_id = $2`, [userId, programId]);
}

export async function listCourses(userId: string): Promise<CourseSummary[]> {
  const rows = await sql<{
    id: string;
    title: string;
    description: string;
    lesson_count: number | string;
  }>(
    `select c.id, c.title, c.description,
            (select count(*) from course_lessons l where l.course_id = c.id) as lesson_count
     from courses c
     where c.created_by = $1
     order by c.updated_at desc`,
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    lessonCount: Number(row.lesson_count) || 0,
  }));
}

export async function getCourse(userId: string, courseId: string): Promise<CourseDetail | null> {
  const courses = await sql<{ id: string; title: string; description: string }>(
    `select id, title, description from courses where id = $1 and created_by = $2`,
    [courseId, userId],
  );
  const course = courses[0];
  if (!course) return null;
  const lessons = await sql<{ title: string; body: string }>(
    `select title, body from course_lessons where course_id = $1 order by position asc`,
    [courseId],
  );
  return { id: course.id, title: course.title, description: course.description, lessons };
}

export async function createCourse(userId: string, input: CourseInput): Promise<string> {
  const courseId = randomUUID();
  await withTransaction(async (query) => {
    await query(
      `insert into courses (id, created_by, title, description) values ($1, $2, $3, $4)`,
      [courseId, userId, input.title, input.description],
    );
    for (const [index, lesson] of input.lessons.entries()) {
      await query(
        `insert into course_lessons (id, course_id, position, title, body)
         values ($1, $2, $3, $4, $5)`,
        [randomUUID(), courseId, index, lesson.title, lesson.body],
      );
    }
  });
  return courseId;
}
