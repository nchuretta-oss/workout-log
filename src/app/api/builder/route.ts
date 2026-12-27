import { requireApiUser } from "@/lib/auth";
import {
  createStructuredWorkout,
  listStructuredWorkouts,
  parseStructuredWorkoutInput,
} from "@/lib/structure";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export async function GET() {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  return json({ workouts: await listStructuredWorkouts(user.id) });
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    if (user instanceof Response) return user;
    const input = parseStructuredWorkoutInput(await request.json());
    const id = await createStructuredWorkout(user.id, input);
    return json({ id }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save workout";
    return json({ error: message }, 400);
  }
}
