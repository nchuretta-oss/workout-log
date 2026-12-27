import { requireApiUser } from "@/lib/auth";
import {
  deleteStructuredWorkout,
  getStructuredWorkout,
  parseStructuredWorkoutInput,
  updateStructuredWorkout,
} from "@/lib/structure";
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
  if (!isVisitorId(id)) return json({ error: "Workout not found" }, 404);
  const workout = await getStructuredWorkout(user.id, id);
  if (!workout) return json({ error: "Workout not found" }, 404);
  return json({ workout });
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const user = await requireApiUser();
    if (user instanceof Response) return user;
    const { id } = await context.params;
    if (!isVisitorId(id)) return json({ error: "Workout not found" }, 404);
    const input = parseStructuredWorkoutInput(await request.json());
    const ok = await updateStructuredWorkout(user.id, id, input);
    if (!ok) return json({ error: "Workout not found" }, 404);
    return json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save workout";
    return json({ error: message }, 400);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  const { id } = await context.params;
  if (!isVisitorId(id)) return json({ error: "Workout not found" }, 404);
  const ok = await deleteStructuredWorkout(user.id, id);
  if (!ok) return json({ error: "Workout not found" }, 404);
  return json({ ok: true });
}
