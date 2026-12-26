import { requireApiDeveloper } from "@/lib/auth";
import { createCourse, listCourses, parseCourseInput } from "@/lib/training";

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
  return json({ courses: await listCourses(user.id) });
}

export async function POST(request: Request) {
  try {
    const user = await requireApiDeveloper();
    if (user instanceof Response) return user;
    const input = parseCourseInput(await request.json());
    const id = await createCourse(user.id, input);
    return json({ id }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save course";
    return json({ error: message }, 400);
  }
}
