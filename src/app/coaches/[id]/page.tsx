import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { requireUser } from "@/lib/auth";
import { getCoachProfile } from "@/lib/coaching";
import { isVisitorId } from "@/lib/visitor-id";

export const dynamic = "force-dynamic";

export default async function CoachProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  if (!isVisitorId(id)) notFound();
  const profile = await getCoachProfile(id);
  if (!profile) notFound();

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          user.id === profile.id ? (
            <Link href={`/coaches/${profile.id}/edit`} className="btn-primary">
              Edit profile
            </Link>
          ) : null
        }
      />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <p className="kicker">Coach profile</p>
        <h2 className="mt-1 text-5xl font-bold leading-none">{profile.displayName}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">@{profile.username}</p>
        <section className="panel mt-5 p-4">
          <p className="kicker">Bio</p>
          <p className="mt-2 whitespace-pre-wrap">
            {profile.bio || "This coach has not added a bio yet."}
          </p>
        </section>
        {user.id === profile.id ? (
          <section className="panel mt-4 p-4">
            <p className="kicker">Your athletes</p>
            {profile.athletes.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">No athletes linked yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {profile.athletes.map((athlete) => (
                  <li key={athlete.id} className="rounded-sm bg-[var(--panel-2)] px-3 py-2">
                    {athlete.displayName}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
      </main>
    </div>
  );
}
