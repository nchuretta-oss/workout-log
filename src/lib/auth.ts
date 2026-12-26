import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { getVisitorId } from "./visitor";

export const SESSION_COOKIE = "nf_session";
const SESSION_DAYS = 60;
const DEV_USERNAME = "Dev";
const DEV_PASSWORD = "pass";

export type UserRole = "user" | "developer" | "coach" | "athlete";

export type AuthUser = {
  id: string;
  username: string;
  role: UserRole;
  visitorId: string;
};

type UserRow = {
  id: string;
  username: string;
  role: UserRole;
  visitor_id: string;
  password_hash: string;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function normalizeUsername(username: string): string {
  return username.trim();
}

export function validateUsername(username: string): string | null {
  const value = normalizeUsername(username);
  if (value.length < 3 || value.length > 32) {
    return "Username must be 3 to 32 characters";
  }
  if (!/^[a-zA-Z0-9_]+$/.test(value)) {
    return "Username can only use letters, numbers, and underscores";
  }
  return null;
}

export function validateSignupPassword(password: string): string | null {
  if (password.length < 4 || password.length > 128) {
    return "Password must be 4 to 128 characters";
  }
  return null;
}

export async function ensureDevUser(): Promise<void> {
  const existing = await sql<{ id: string }>(
    `select id from users where lower(username) = lower($1)`,
    [DEV_USERNAME],
  );
  if (existing[0]) return;

  const visitorId = randomUUID();
  await sql(`insert into visitors (id) values ($1) on conflict (id) do nothing`, [visitorId]);
  try {
    await sql(
      `insert into users (id, username, password_hash, role, visitor_id)
       values ($1, $2, $3, 'developer', $4)`,
      [randomUUID(), DEV_USERNAME, await hashPassword(DEV_PASSWORD), visitorId],
    );
  } catch {
    // Another request created the developer account first.
  }
}

async function findUserByUsername(username: string): Promise<UserRow | null> {
  const rows = await sql<UserRow>(
    `select id, username, role, visitor_id, password_hash
     from users
     where lower(username) = lower($1)`,
    [normalizeUsername(username)],
  );
  return rows[0] ?? null;
}

async function claimVisitorWorkouts(user: AuthUser, browserVisitorId: string | null): Promise<void> {
  if (!browserVisitorId || browserVisitorId === user.visitorId) return;
  const claimed = await sql<{ id: string }>(
    `select id from users where visitor_id = $1`,
    [browserVisitorId],
  );
  if (claimed[0]) return;
  await sql(
    `update workouts
     set visitor_id = $1, user_id = $2
     where visitor_id = $3 and user_id is null`,
    [user.visitorId, user.id, browserVisitorId],
  );
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [randomUUID(), userId, hashToken(token), expires.toISOString()],
  );
  return token;
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await sql(`delete from sessions where token_hash = $1`, [hashToken(token)]);
  }
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<AuthUser | null> {
  await ensureDevUser();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await sql<UserRow & { expires_at: string | Date }>(
    `select u.id, u.username, u.role, u.visitor_id, u.password_hash, s.expires_at
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await sql(`delete from sessions where token_hash = $1`, [hashToken(token)]);
    return null;
  }
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    visitorId: row.visitor_id,
  };
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireDeveloper(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "developer") redirect("/");
  return user;
}

export async function requireApiUser(): Promise<AuthUser | Response> {
  const user = await getSessionUser();
  if (!user) {
    return Response.json(
      { error: "Sign in required" },
      { status: 401, headers: { "cache-control": "private, no-store" } },
    );
  }
  return user;
}

export async function requireApiDeveloper(): Promise<AuthUser | Response> {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  if (user.role !== "developer") {
    return Response.json(
      { error: "Developer access required" },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }
  return user;
}

export async function signIn(username: string, password: string): Promise<AuthUser | null> {
  await ensureDevUser();
  const row = await findUserByUsername(username);
  if (!row) return null;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;
  const user: AuthUser = {
    id: row.id,
    username: row.username,
    role: row.role,
    visitorId: row.visitor_id,
  };
  await claimVisitorWorkouts(user, await getVisitorId());
  return user;
}

export async function signUp(username: string, password: string): Promise<AuthUser | string> {
  await ensureDevUser();
  const usernameError = validateUsername(username);
  if (usernameError) return usernameError;
  const passwordError = validateSignupPassword(password);
  if (passwordError) return passwordError;
  if (normalizeUsername(username).toLowerCase() === DEV_USERNAME.toLowerCase()) {
    return "That username is reserved";
  }

  const existing = await findUserByUsername(username);
  if (existing) return "That username is already taken";

  const browserVisitorId = await getVisitorId();
  let visitorId = browserVisitorId;
  if (visitorId) {
    const claimed = await sql<{ id: string }>(`select id from users where visitor_id = $1`, [visitorId]);
    if (claimed[0]) visitorId = null;
  }
  if (!visitorId) visitorId = randomUUID();

  await sql(`insert into visitors (id) values ($1) on conflict (id) do nothing`, [visitorId]);
  const userId = randomUUID();
  try {
    await sql(
      `insert into users (id, username, password_hash, role, visitor_id)
       values ($1, $2, $3, 'user', $4)`,
      [userId, normalizeUsername(username), await hashPassword(password), visitorId],
    );
  } catch {
    return "That username is already taken";
  }

  await sql(
    `update workouts set user_id = $1 where visitor_id = $2 and user_id is null`,
    [userId, visitorId],
  );

  return {
    id: userId,
    username: normalizeUsername(username),
    role: "user",
    visitorId,
  };
}
