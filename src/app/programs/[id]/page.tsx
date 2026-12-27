import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { FollowProgramButton } from "@/components/FollowProgramButton";
import { StructurePreview } from "@/components/StructurePreview";
import { requireUser } from "@/lib/auth";
import { sportLabel } from "@/lib/sports";
import { getVisibleProgram } from "@/lib/training";
import { isVisitorId } from "@/lib/visitor-id";

export const dynamic = "force-dynamic";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  if (!isVisitorId(id)) notFound();
  const program = await getVisibleProgram(user.id, id);
  if (!program) notFound();

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">{sportLabel(program.sport)} program</p>
        <h2 className="mt-1 text-4xl font-bold leading-none">{program.title}</h2>
        {program.description ? (
          <p className="mt-3 text-sm text-[var(--muted)]">{program.description}</p>
        ) : null}
        <div className="mt-4">
          <FollowProgramButton programId={program.id} following={program.following} />
        </div>
        <section className="mt-5 space-y-3">
          {program.workouts.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">This program has no sessions yet.</p>
          ) : (
            program.workouts.map((workout, index) => (
              <article key={`${workout.title}-${index}`} className="space-y-3">
                <div className="panel p-4">
                  <p className="kicker">{sportLabel(workout.sport)}</p>
                  <h3 className="mt-1 text-2xl font-bold">{workout.title}</h3>
                  {workout.notes ? (
                    <p className="mt-2 text-sm text-[var(--muted)]">{workout.notes}</p>
                  ) : null}
                  <Link
                    href={`/workouts/new?sport=${workout.sport}&program=${program.id}&item=${index}`}
                    className="btn-primary mt-4"
                  >
                    Log this session
                  </Link>
                </div>
                {workout.steps.length > 0 ? (
                  <StructurePreview steps={workout.steps} sport={workout.sport} />
                ) : null}
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
