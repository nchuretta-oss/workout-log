import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { requireUser } from "@/lib/auth";
import { getAthleteCoach, getCoachProfile } from "@/lib/coaching";
import { formatDuration, formatWorkoutDate } from "@/lib/format";
import { formatDistance, sportLabel } from "@/lib/sports";
import { listFollowedPrograms } from "@/lib/training";
import { listWorkouts } from "@/lib/workouts";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  const workouts = await listWorkouts(user.visitorId);
  const coachProfile = user.role === "coach" ? await getCoachProfile(user.id) : null;
  const linkedCoach = user.role === "athlete" ? await getAthleteCoach(user.id) : null;
  const followedPrograms = user.role === "developer" ? [] : await listFollowedPrograms(user.id);

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href="/workouts/new" className="btn-primary hidden sm:inline-flex">
            Log workout
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-28 sm:px-6 sm:pb-10">
        <div className="mb-5">
          <p className="kicker">Training log</p>
          <h2 className="mt-1 text-4xl font-bold leading-none">Past sessions</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Signed in as {user.username}
            {user.email ? ` · ${user.email}` : ""}
            {user.role !== "user" ? ` · ${user.role}` : ""}. Workouts stay with this account.
          </p>
        </div>

        {!user.email && user.role !== "developer" ? (
          <section className="panel mb-4 p-4">
            <p className="kicker">Account</p>
            <p className="mt-1 text-lg font-bold">Add an email to this account</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              You can still sign in with your username. Adding an email lets you sign in with that
              address too.
            </p>
            <Link href="/account" className="btn-primary mt-4">
              Add email
            </Link>
          </section>
        ) : null}

        {linkedCoach ? (
          <Link href={`/coaches/${linkedCoach.id}`} className="panel mb-4 block p-4">
            <p className="kicker">Your coach</p>
            <p className="mt-1 text-2xl font-bold">{linkedCoach.displayName}</p>
            <p className="text-sm text-[var(--muted)]">Open coach profile</p>
          </Link>
        ) : null}

        {coachProfile ? (
          <section className="panel mb-4 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="kicker">Roster</p>
                <h3 className="text-2xl font-bold">Linked athletes</h3>
              </div>
              <Link href={`/coaches/${coachProfile.id}`} className="text-sm font-semibold uppercase tracking-wide text-[var(--accent)]">
                Profile
              </Link>
            </div>
            {coachProfile.athletes.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No athletes linked yet.</p>
            ) : (
              <ul className="space-y-2">
                {coachProfile.athletes.map((athlete) => (
                  <li key={athlete.id} className="rounded-sm bg-[var(--panel-2)] px-3 py-2">
                    {athlete.displayName}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {followedPrograms.length > 0 ? (
          <section className="panel mb-4 p-4">
            <p className="kicker">Following</p>
            <ul className="mt-3 space-y-2">
              {followedPrograms.map((program) => (
                <li key={program.id}>
                  <Link href={`/programs/${program.id}`} className="block rounded-sm bg-[var(--panel-2)] px-3 py-2">
                    <span className="font-semibold">{program.title}</span>
                    <span className="ml-2 text-sm text-[var(--muted)]">{sportLabel(program.sport)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {workouts.length === 0 ? (
          <section className="panel px-5 py-10 text-center">
            <p className="text-2xl font-bold">No sessions yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
              Log swim, bike, run, strength, or another sport with the fields that fit that session.
            </p>
            <Link href="/workouts/new" className="btn-primary mt-6">
              Log your first workout
            </Link>
          </section>
        ) : (
          <ul className="space-y-3">
            {workouts.map((workout) => (
              <li key={workout.id}>
                <Link href={`/workouts/${workout.id}`} className="panel block p-4 transition hover:bg-[var(--panel-2)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="kicker">
                        {sportLabel(workout.sport)} · {formatWorkoutDate(workout.performedOn)}
                      </p>
                      <p className="mt-1 truncate text-2xl font-bold">
                        {workout.exerciseNames.join(" · ") || sportLabel(workout.sport)}
                      </p>
                      {workout.notes ? (
                        <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">{workout.notes}</p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {workout.sport === "strength"
                        ? `${workout.setCount} ${workout.setCount === 1 ? "set" : "sets"}`
                        : [
                            formatDistance(workout.distanceMeters, workout.sport),
                            workout.durationSeconds !== null
                              ? formatDuration(workout.durationSeconds)
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || sportLabel(workout.sport)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-[var(--line)] bg-[var(--bg)]/95 p-3 sm:hidden">
        <Link href="/workouts/new" className="btn-primary w-full">
          Log workout
        </Link>
      </div>
    </div>
  );
}
