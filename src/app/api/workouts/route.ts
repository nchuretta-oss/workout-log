import { requireVisitorId } from "@/lib/visitor";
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
    const visitorId = await requireVisitorId();
    const workouts = await listWorkouts(visitorId);
    return json({ workouts });
  } catch {
    return json({ error: "Could not load workouts" }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const visitorId = await requireVisitorId();
    const input = parseWorkoutInput(await request.json());
    const id = await createWorkout(visitorId, input);
    return json({ id }, 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      return json({ error: error.message }, 400);
    }
    return json({ error: "Could not save workout" }, 500);
  }
}
