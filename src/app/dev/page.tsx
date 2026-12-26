import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { requireDeveloper } from "@/lib/auth";
import { listCourses, listPrograms } from "@/lib/training";

export const dynamic = "force-dynamic";

export default async function DevHomePage() {
  const user = await requireDeveloper();
  const [programs, courses] = await Promise.all([listPrograms(user.id), listCourses(user.id)]);

  return (
    <div className="min-h-screen">
      <AppHeader
        signedIn
        developer
        action={
          <Link href="/" className="text-sm font-medium text-[var(--muted)]">
            Workout log
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Dev mode</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Add workout programs and courses for NickFit02.
          </p>
        </div>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">Programs</h3>
            <Link
              href="/dev/programs/new"
              className="rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[#1a1408]"
            >
              Add program
            </Link>
          </div>
          {programs.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No programs yet.</p>
          ) : (
            <ul className="space-y-2">
              {programs.map((program) => (
                <li key={program.id} className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
                  <p className="font-medium">{program.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {program.workoutCount} {program.workoutCount === 1 ? "workout" : "workouts"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">Courses</h3>
            <Link
              href="/dev/courses/new"
              className="rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[#1a1408]"
            >
              Add course
            </Link>
          </div>
          {courses.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No courses yet.</p>
          ) : (
            <ul className="space-y-2">
              {courses.map((course) => (
                <li key={course.id} className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3">
                  <p className="font-medium">{course.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] p-4">
          <h3 className="text-lg font-semibold">Coach and athlete linking</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">
            This space is reserved for connecting athletes to coaches. The data model already has
            coach and athlete roles plus a link table, and the linking flow will be added later.
          </p>
        </section>
      </main>
    </div>
  );
}
