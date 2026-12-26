import { createSession, setSessionCookie, signIn } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: unknown; password?: unknown };
    const username = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";
    const user = await signIn(username, password);
    if (!user) {
      return Response.json(
        { error: "Username, email, or password is incorrect" },
        { status: 401, headers: { "cache-control": "private, no-store" } },
      );
    }
    const token = await createSession(user.id);
    await setSessionCookie(token);
    return Response.json(
      { username: user.username, role: user.role, needsEmail: !user.email && user.role !== "developer" },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Could not sign in" },
      { status: 500, headers: { "cache-control": "private, no-store" } },
    );
  }
}
