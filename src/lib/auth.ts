import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { getVisitorId } from "./visitor";

export const SESSION_COOKIE = "nf_session";
const SESSION_DAYS = 60;
const DEV_USERNAME = "Dev";
const devSync = globalThis as unknown as { nickfitDevPasswordReady?: boolean };

function configuredDevPassword(): string {
  return process.env.NICKFIT_DEV_PASSWORD ?? "";
}

function isProductionBuild(): boolean {
  return (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.npm_lifecycle_event === "build"
  );
}

export type UserRole = "user" | "developer" | "coach" | "athlete";

export type AuthUser = {
  id: string;
  username: string;
  email: string | null;
  role: UserRole;
  visitorId: string;
};

type UserRow = {
  id: string;
  username: string;
  email: string | null;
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

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): string | null {
  const value = normalizeEmail(email);
  if (!value) return "Email is required";
  if (value.length > 254) return "Email is too long";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "Enter a valid email address";
  }
  return null;
}

function toAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    visitorId: row.visitor_id,
  };
}

export async function ensureDevUser(): Promise<void> {
  // The host build runs before migrations, so the users table may not exist yet.
  if (isProductionBuild()) return;
  if (devSync.nickfitDevPasswordReady) return;

  const password = configuredDevPassword();
  // Without the app secret, leave an existing developer account alone and do not create one.
  if (!password) return;

  const existing = await sql<{ id: string; password_hash: string }>(
    `select id, password_hash from users where lower(username) = lower($1)`,
    [DEV_USERNAME],
  );
  if (existing[0]) {
    const matches = await verifyPassword(password, existing[0].password_hash);
    if (!matches) {
      await sql(`update users set password_hash = $2 where id = $1`, [
        existing[0].id,
        await hashPassword(password),
      ]);
    }
    devSync.nickfitDevPasswordReady = true;
    return;
  }

  const visitorId = randomUUID();
  await sql(`insert into visitors (id) values ($1) on conflict (id) do nothing`, [visitorId]);
  try {
    await sql(
      `insert into users (id, username, password_hash, role, visitor_id)
       values ($1, $2, $3, 'developer', $4)`,
      [randomUUID(), DEV_USERNAME, await hashPassword(password), visitorId],
    );
  } catch {
    // Another request created the developer account first.
  }
  const created = await sql<{ id: string; password_hash: string }>(
    `select id, password_hash from users where lower(username) = lower($1)`,
    [DEV_USERNAME],
  );
  if (!created[0]) return;
  if (!(await verifyPassword(password, created[0].password_hash))) {
    await sql(`update users set password_hash = $2 where id = $1`, [
      created[0].id,
      await hashPassword(password),
    ]);
  }
  devSync.nickfitDevPasswordReady = true;
}

async function findUserByUsername(username: string): Promise<UserRow | null> {
  const rows = await sql<UserRow>(
    `select id, username, email, role, visitor_id, password_hash
     from users
     where lower(username) = lower($1)`,
    [normalizeUsername(username)],
  );
  return rows[0] ?? null;
}

async function findUserByEmail(email: string): Promise<UserRow | null> {
  const value = normalizeEmail(email);
  if (!value) return null;
  const rows = await sql<UserRow>(
    `select id, username, email, role, visitor_id, password_hash
     from users
     where email is not null and lower(email) = lower($1)`,
    [value],
  );
  return rows[0] ?? null;
}

async function findUserByLogin(identifier: string): Promise<UserRow | null> {
  const value = identifier.trim();
  if (!value) return null;
  if (value.includes("@")) {
    return (await findUserByEmail(value)) ?? (await findUserByUsername(value));
  }
  return (await findUserByUsername(value)) ?? (await findUserByEmail(value));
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
  if (isProductionBuild()) return null;
  await ensureDevUser();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await sql<UserRow & { expires_at: string | Date }>(
    `select u.id, u.username, u.email, u.role, u.visitor_id, u.password_hash, s.expires_at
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
  return toAuthUser(row);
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

export function canManagePrograms(role: UserRole): boolean {
  return role === "developer" || role === "coach";
}

export async function requireApiProgramEditor(): Promise<AuthUser | Response> {
  const user = await requireApiUser();
  if (user instanceof Response) return user;
  if (!canManagePrograms(user.role)) {
    return Response.json(
      { error: "Coach or developer access required" },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }
  return user;
}

export async function signIn(identifier: string, password: string): Promise<AuthUser | null> {
  await ensureDevUser();
  const row = await findUserByLogin(identifier);
  if (!row) return null;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;
  const user = toAuthUser(row);
  await claimVisitorWorkouts(user, await getVisitorId());
  return user;
}

export async function addAccountEmail(userId: string, email: string): Promise<string | null> {
  const emailError = validateEmail(email);
  if (emailError) return emailError;
  const normalized = normalizeEmail(email);
  const taken = await findUserByEmail(normalized);
  if (taken && taken.id !== userId) return "That email is already in use";
  try {
    const updated = await sql<{ id: string }>(
      `update users
       set email = $2
       where id = $1
       returning id`,
      [userId, normalized],
    );
    return updated[0] ? null : "Account not found";
  } catch {
    return "That email is already in use";
  }
}

export async function signUp(
  username: string,
  email: string,
  password: string,
): Promise<AuthUser | string> {
  await ensureDevUser();
  const usernameError = validateUsername(username);
  if (usernameError) return usernameError;
  const emailError = validateEmail(email);
  if (emailError) return emailError;
  const passwordError = validateSignupPassword(password);
  if (passwordError) return passwordError;
  if (normalizeUsername(username).toLowerCase() === DEV_USERNAME.toLowerCase()) {
    return "That username is reserved";
  }

  const existing = await findUserByUsername(username);
  if (existing) return "That username is already taken";
  const existingEmail = await findUserByEmail(email);
  if (existingEmail) return "That email is already in use";
  const normalizedEmail = normalizeEmail(email);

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
      `insert into users (id, username, email, password_hash, role, visitor_id)
       values ($1, $2, $3, $4, 'user', $5)`,
      [userId, normalizeUsername(username), normalizedEmail, await hashPassword(password), visitorId],
    );
  } catch {
    const emailTaken = await findUserByEmail(normalizedEmail);
    if (emailTaken) return "That email is already in use";
    return "That username is already taken";
  }

  await sql(
    `update workouts set user_id = $1 where visitor_id = $2 and user_id is null`,
    [userId, visitorId],
  );

  return {
    id: userId,
    username: normalizeUsername(username),
    email: normalizedEmail,
    role: "user",
    visitorId,
  };
}
