import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { CoachProfileForm } from "@/components/CoachProfileForm";
import { requireUser } from "@/lib/auth";
import { getCoachProfile } from "@/lib/coaching";
import { isVisitorId } from "@/lib/visitor-id";

export const dynamic = "force-dynamic";

export default async function EditCoachProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  if (!isVisitorId(id)) notFound();
  if (user.id !== id || user.role !== "coach") redirect(`/coaches/${id}`);
  const profile = await getCoachProfile(id);
  if (!profile) notFound();

  return (
    <div className="min-h-screen">
      <AppHeader
        action={
          <Link href={`/coaches/${id}`} className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
            Cancel
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-xl px-4 py-6 sm:px-6">
        <p className="kicker">Coach profile</p>
        <h2 className="mt-1 mb-5 text-4xl font-bold leading-none">Edit profile</h2>
        <section className="panel p-4">
          <CoachProfileForm coachId={profile.id} displayName={profile.displayName} bio={profile.bio} />
        </section>
      </main>
    </div>
  );
}
