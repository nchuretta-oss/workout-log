import { requireApiUser } from "@/lib/auth";
import { createWorkout, listWorkouts } from "@/lib/workouts";
import { parseWorkoutInput, ValidationError } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export async function GET() {
  try {
    const user = await requireApiUser();
    if (user instanceof Response) return user;
    const workouts = await listWorkouts(user.visitorId);
    return json({ workouts });
  } catch {
    return json({ error: "Could not load workouts" }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    if (user instanceof Response) return user;
    const input = parseWorkoutInput(await request.json());
    const id = await createWorkout(user.visitorId, input, user.id);
    return json({ id }, 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      return json({ error: error.message }, 400);
    }
    return json({ error: "Could not save workout" }, 500);
  }
}
