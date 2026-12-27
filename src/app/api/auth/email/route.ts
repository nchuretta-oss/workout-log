import { addAccountEmail, requireApiUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  try {
    const body = (await request.json()) as { email?: unknown };
    const email = typeof body.email === "string" ? body.email : "";
    const error = await addAccountEmail(user.id, email);
    if (error) {
      return Response.json(
        { error },
        { status: 400, headers: { "cache-control": "private, no-store" } },
      );
    }
    return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
  } catch {
    return Response.json(
      { error: "Could not save email" },
      { status: 500, headers: { "cache-control": "private, no-store" } },
    );
  }
}
