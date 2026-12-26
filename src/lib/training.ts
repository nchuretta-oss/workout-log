import { randomUUID } from "node:crypto";
import { sql, withTransaction } from "./db";

export type ProgramWorkoutInput = {
  title: string;
  notes: string;
};

export type ProgramInput = {
  title: string;
  description: string;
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
  workoutCount: number;
};

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  lessonCount: number;
};

export type ProgramDetail = ProgramInput & { id: string };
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

export function parseProgramInput(body: unknown): ProgramInput {
  if (!body || typeof body !== "object") throw new Error("Program data is required");
  const data = body as Record<string, unknown>;
  const workoutsRaw = Array.isArray(data.workouts) ? data.workouts : [];
  if (workoutsRaw.length > 40) throw new Error("Too many program workouts");
  return {
    title: requireTitle(data.title, "Program title"),
    description: optionalText(data.description, "Program description", 4000),
    workouts: workoutsRaw.map((item, index) => {
      if (!item || typeof item !== "object") throw new Error(`Workout ${index + 1} is invalid`);
      const row = item as Record<string, unknown>;
      return {
        title: requireTitle(row.title, `Workout ${index + 1} title`),
        notes: optionalText(row.notes, `Workout ${index + 1} notes`, 4000),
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

export async function listPrograms(userId: string): Promise<ProgramSummary[]> {
  const rows = await sql<{
    id: string;
    title: string;
    description: string;
    workout_count: number | string;
  }>(
    `select p.id, p.title, p.description,
            (select count(*) from program_workouts w where w.program_id = p.id) as workout_count
     from programs p
     where p.created_by = $1
     order by p.updated_at desc`,
    [userId],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    workoutCount: Number(row.workout_count) || 0,
  }));
}

export async function getProgram(userId: string, programId: string): Promise<ProgramDetail | null> {
  const programs = await sql<{ id: string; title: string; description: string }>(
    `select id, title, description from programs where id = $1 and created_by = $2`,
    [programId, userId],
  );
  const program = programs[0];
  if (!program) return null;
  const workouts = await sql<{ title: string; notes: string }>(
    `select title, notes from program_workouts where program_id = $1 order by position asc`,
    [programId],
  );
  return { id: program.id, title: program.title, description: program.description, workouts };
}

export async function createProgram(userId: string, input: ProgramInput): Promise<string> {
  const programId = randomUUID();
  await withTransaction(async (query) => {
    await query(
      `insert into programs (id, created_by, title, description) values ($1, $2, $3, $4)`,
      [programId, userId, input.title, input.description],
    );
    for (const [index, workout] of input.workouts.entries()) {
      await query(
        `insert into program_workouts (id, program_id, position, title, notes)
         values ($1, $2, $3, $4, $5)`,
        [randomUUID(), programId, index, workout.title, workout.notes],
      );
    }
  });
  return programId;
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
