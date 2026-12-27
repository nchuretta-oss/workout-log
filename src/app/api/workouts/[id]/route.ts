import { requireApiUser } from "@/lib/auth";
import { isVisitorId } from "@/lib/visitor-id";
import { deleteWorkout, getWorkout, updateWorkout } from "@/lib/workouts";
import { parseWorkoutInput, ValidationError } from "@/lib/validate";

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
  try {
    const user = await requireApiUser();
    if (user instanceof Response) return user;
    const { id } = await context.params;
    if (!isVisitorId(id)) return json({ error: "Workout not found" }, 404);
    const workout = await getWorkout(user.visitorId, id);
    if (!workout) return json({ error: "Workout not found" }, 404);
    return json({ workout });
  } catch {
    return json({ error: "Could not load workout" }, 500);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const user = await requireApiUser();
    if (user instanceof Response) return user;
    const { id } = await context.params;
    if (!isVisitorId(id)) return json({ error: "Workout not found" }, 404);
    const input = parseWorkoutInput(await request.json());
    const updated = await updateWorkout(user.visitorId, id, input);
    if (!updated) return json({ error: "Workout not found" }, 404);
    return json({ id });
  } catch (error) {
    if (error instanceof ValidationError) {
      return json({ error: error.message }, 400);
    }
    return json({ error: "Could not update workout" }, 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireApiUser();
    if (user instanceof Response) return user;
    const { id } = await context.params;
    if (!isVisitorId(id)) return json({ error: "Workout not found" }, 404);
    const deleted = await deleteWorkout(user.visitorId, id);
    if (!deleted) return json({ error: "Workout not found" }, 404);
    return new Response(null, {
      status: 204,
      headers: { "cache-control": "private, no-store" },
    });
  } catch {
    return json({ error: "Could not delete workout" }, 500);
  }
}
