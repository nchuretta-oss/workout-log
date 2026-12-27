import { requireApiUser } from "@/lib/auth";
import { followProgram, unfollowProgram } from "@/lib/training";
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

export async function POST(_request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!isVisitorId(id)) return json({ error: "Program not found" }, 404);
  const ok = await followProgram(user.id, id);
  if (!ok) return json({ error: "Program not found" }, 404);
  return json({ ok: true });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!isVisitorId(id)) return json({ error: "Program not found" }, 404);
  await unfollowProgram(user.id, id);
  return json({ ok: true });
}
