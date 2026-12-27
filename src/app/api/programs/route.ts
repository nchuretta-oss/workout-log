import { requireApiProgramEditor, requireApiUser } from "@/lib/auth";
import { createProgram, listPublishedPrograms, parseProgramInput } from "@/lib/training";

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
  return json({ programs: await listPublishedPrograms(user.id) });
}

export async function POST(request: Request) {
  try {
    const user = await requireApiProgramEditor();
    if (user instanceof Response) return user;
    const input = parseProgramInput(await request.json());
    const id = await createProgram(user.id, input);
    return json({ id }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save program";
    return json({ error: message }, 400);
  }
}
