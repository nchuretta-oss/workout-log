import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { LinkAccountsForm } from "@/components/LinkAccountsForm";
import { requireDeveloper } from "@/lib/auth";
import { listAccounts, listLinks } from "@/lib/coaching";
import { sportLabel } from "@/lib/sports";
import { listCourses, listPrograms } from "@/lib/training";

export const dynamic = "force-dynamic";

export default async function DevHomePage() {
  const user = await requireDeveloper();
  const [programs, courses, accounts, links] = await Promise.all([
    listPrograms(user.id),
    listCourses(user.id),
    listAccounts(),
    listLinks(),
  ]);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <div>
          <p className="kicker">Control room</p>
          <h2 className="mt-1 text-4xl font-bold leading-none">Dev mode</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Add programs and courses, and connect athlete accounts to coaches.
          </p>
        </div>

        <section className="panel p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-2xl font-bold">Programs</h3>
            <Link href="/dev/programs/new" className="btn-primary">
              Add program
            </Link>
          </div>
          {programs.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No programs yet.</p>
          ) : (
            <ul className="space-y-2">
              {programs.map((program) => (
                <li key={program.id} className="rounded-sm bg-[var(--panel-2)] p-3">
                  <p className="font-semibold">{program.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {sportLabel(program.sport)} · {program.workoutCount}{" "}
                    {program.workoutCount === 1 ? "workout" : "workouts"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-2xl font-bold">Courses</h3>
            <Link href="/dev/courses/new" className="btn-primary">
              Add course
            </Link>
          </div>
          {courses.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No courses yet.</p>
          ) : (
            <ul className="space-y-2">
              {courses.map((course) => (
                <li key={course.id} className="rounded-sm bg-[var(--panel-2)] p-3">
                  <p className="font-semibold">{course.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-4">
          <h3 className="text-2xl font-bold">Coach and athlete linking</h3>
          <p className="mt-2 mb-4 text-sm text-[var(--muted)]">
            Connect an athlete account to a coach. Linking sets those accounts to the coach and athlete roles.
          </p>
          <LinkAccountsForm accounts={accounts} />
          <div className="mt-4">
            <p className="kicker mb-2">Active links</p>
            {links.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No athletes linked yet.</p>
            ) : (
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.id} className="rounded-sm bg-[var(--panel-2)] px-3 py-2 text-sm">
                    {link.athleteUsername} → {link.coachUsername}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
