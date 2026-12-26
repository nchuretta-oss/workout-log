import { requireApiDeveloper } from "@/lib/auth";
import { linkAthleteToCoach, listAccounts, listLinks } from "@/lib/coaching";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export async function GET() {
  const user = await requireApiDeveloper();
  if (user instanceof Response) return user;
  const [accounts, links] = await Promise.all([listAccounts(), listLinks()]);
  return json({ accounts, links });
}

export async function POST(request: Request) {
  const user = await requireApiDeveloper();
  if (user instanceof Response) return user;
  const body = (await request.json().catch(() => ({}))) as {
    coachUsername?: unknown;
    athleteUsername?: unknown;
  };
  const coachUsername = typeof body.coachUsername === "string" ? body.coachUsername : "";
  const athleteUsername = typeof body.athleteUsername === "string" ? body.athleteUsername : "";
  const error = await linkAthleteToCoach(coachUsername, athleteUsername);
  if (error) return json({ error }, 400);
  return json({ ok: true }, 201);
}
