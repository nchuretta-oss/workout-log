import { requireApiUser } from "@/lib/auth";
import { getCoachProfile, updateCoachProfile } from "@/lib/coaching";
import { isVisitorId } from "@/lib/visitor-id";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!isVisitorId(id)) return json({ error: "Coach not found" }, 404);
  const profile = await getCoachProfile(id);
  if (!profile) return json({ error: "Coach not found" }, 404);
  if (user.id !== profile.id) {
    return json({
      profile: {
        id: profile.id,
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
      },
    });
  }
  return json({ profile });
}

export async function PUT(request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!isVisitorId(id)) return json({ error: "Coach not found" }, 404);
  if (user.id !== id || user.role !== "coach") {
    return json({ error: "You can only edit your own coach profile" }, 403);
  }
  const body = (await request.json().catch(() => ({}))) as {
    displayName?: unknown;
    bio?: unknown;
  };
  const displayName = typeof body.displayName === "string" ? body.displayName : "";
  const bio = typeof body.bio === "string" ? body.bio : "";
  const error = await updateCoachProfile(id, displayName, bio);
  if (error) return json({ error }, 400);
  return json({ ok: true });
}
