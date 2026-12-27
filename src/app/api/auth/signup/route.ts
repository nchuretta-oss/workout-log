import { createSession, setSessionCookie, signUp } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: unknown;
      email?: unknown;
      password?: unknown;
    };
    const username = typeof body.username === "string" ? body.username : "";
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";
    const result = await signUp(username, email, password);
    if (typeof result === "string") {
      return Response.json(
        { error: result },
        { status: 400, headers: { "cache-control": "private, no-store" } },
      );
    }
    const token = await createSession(result.id);
    await setSessionCookie(token);
    return Response.json(
      { username: result.username, role: result.role },
      { status: 201, headers: { "cache-control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Could not create account" },
      { status: 500, headers: { "cache-control": "private, no-store" } },
    );
  }
}
