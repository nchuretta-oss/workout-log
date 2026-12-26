import { randomUUID } from "node:crypto";
import { sql, withTransaction } from "./db";
import type { UserRole } from "./auth";

export type AccountSummary = {
  id: string;
  username: string;
  role: UserRole;
  displayName: string;
};

export type CoachProfile = {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  athletes: AccountSummary[];
};

export type CoachAthleteLink = {
  id: string;
  coachUsername: string;
  athleteUsername: string;
  status: string;
};

function displayName(username: string, name: string): string {
  return name.trim() || username;
}

export async function listAccounts(): Promise<AccountSummary[]> {
  const rows = await sql<{
    id: string;
    username: string;
    role: UserRole;
    display_name: string;
  }>(
    `select id, username, role, display_name
     from users
     where role <> 'developer'
     order by lower(username) asc`,
  );
  return rows.map((row) => ({
    id: row.id,
    username: row.username,
    role: row.role,
    displayName: displayName(row.username, row.display_name),
  }));
}

export async function listLinks(): Promise<CoachAthleteLink[]> {
  const rows = await sql<{
    id: string;
    coach_username: string;
    athlete_username: string;
    status: string;
  }>(
    `select l.id, c.username as coach_username, a.username as athlete_username, l.status
     from coach_athlete_links l
     join users c on c.id = l.coach_user_id
     join users a on a.id = l.athlete_user_id
     where l.status = 'active'
     order by lower(c.username), lower(a.username)`,
  );
  return rows.map((row) => ({
    id: row.id,
    coachUsername: row.coach_username,
    athleteUsername: row.athlete_username,
    status: row.status,
  }));
}

export async function linkAthleteToCoach(
  coachUsername: string,
  athleteUsername: string,
): Promise<string | null> {
  const coachName = coachUsername.trim();
  const athleteName = athleteUsername.trim();
  if (!coachName || !athleteName) return "Coach and athlete usernames are required";
  if (coachName.toLowerCase() === athleteName.toLowerCase()) {
    return "Coach and athlete must be different accounts";
  }

  const users = await sql<{ id: string; username: string; role: UserRole }>(
    `select id, username, role from users where lower(username) in (lower($1), lower($2))`,
    [coachName, athleteName],
  );
  const coach = users.find((user) => user.username.toLowerCase() === coachName.toLowerCase());
  const athlete = users.find((user) => user.username.toLowerCase() === athleteName.toLowerCase());
  if (!coach) return "Coach account not found";
  if (!athlete) return "Athlete account not found";
  if (coach.role === "developer" || athlete.role === "developer") {
    return "The developer account cannot be linked as a coach or athlete";
  }

  await withTransaction(async (query) => {
    await query(
      `update users
       set role = 'coach',
           display_name = case when display_name = '' then username else display_name end
       where id = $1 and role <> 'developer'`,
      [coach.id],
    );
    await query(
      `update users set role = 'athlete' where id = $1 and role <> 'developer'`,
      [athlete.id],
    );
    await query(
      `update coach_athlete_links
       set status = 'ended'
       where athlete_user_id = $1 and status = 'active' and coach_user_id <> $2`,
      [athlete.id, coach.id],
    );
    const existing = await query<{ id: string }>(
      `select id from coach_athlete_links where coach_user_id = $1 and athlete_user_id = $2`,
      [coach.id, athlete.id],
    );
    if (existing[0]) {
      await query(`update coach_athlete_links set status = 'active' where id = $1`, [existing[0].id]);
    } else {
      await query(
        `insert into coach_athlete_links (id, coach_user_id, athlete_user_id, status)
         values ($1, $2, $3, 'active')`,
        [randomUUID(), coach.id, athlete.id],
      );
    }
  });
  return null;
}

export async function listCoaches(): Promise<CoachProfile[]> {
  const coaches = await sql<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
  }>(
    `select id, username, display_name, bio
     from users
     where role = 'coach'
     order by lower(coalesce(nullif(display_name, ''), username))`,
  );
  const profiles: CoachProfile[] = [];
  for (const coach of coaches) {
    profiles.push(await getCoachProfile(coach.id) as CoachProfile);
  }
  return profiles.filter(Boolean);
}

export async function getCoachProfile(coachId: string): Promise<CoachProfile | null> {
  const coaches = await sql<{
    id: string;
    username: string;
    display_name: string;
    bio: string;
    role: UserRole;
  }>(
    `select id, username, display_name, bio, role from users where id = $1`,
    [coachId],
  );
  const coach = coaches[0];
  if (!coach || coach.role !== "coach") return null;

  const athletes = await sql<{
    id: string;
    username: string;
    role: UserRole;
    display_name: string;
  }>(
    `select u.id, u.username, u.role, u.display_name
     from coach_athlete_links l
     join users u on u.id = l.athlete_user_id
     where l.coach_user_id = $1 and l.status = 'active'
     order by lower(u.username)`,
    [coachId],
  );

  return {
    id: coach.id,
    username: coach.username,
    displayName: displayName(coach.username, coach.display_name),
    bio: coach.bio,
    athletes: athletes.map((athlete) => ({
      id: athlete.id,
      username: athlete.username,
      role: athlete.role,
      displayName: displayName(athlete.username, athlete.display_name),
    })),
  };
}

export async function getAthleteCoach(athleteId: string): Promise<CoachProfile | null> {
  const rows = await sql<{ coach_user_id: string }>(
    `select coach_user_id
     from coach_athlete_links
     where athlete_user_id = $1 and status = 'active'
     order by created_at desc
     limit 1`,
    [athleteId],
  );
  if (!rows[0]) return null;
  return getCoachProfile(rows[0].coach_user_id);
}

export async function updateCoachProfile(
  coachId: string,
  displayNameValue: string,
  bio: string,
): Promise<string | null> {
  const name = displayNameValue.trim();
  const bioText = bio.trim();
  if (!name) return "Name is required";
  if (name.length > 80) return "Name is too long";
  if (bioText.length > 600) return "Bio is too long";
  const updated = await sql<{ id: string }>(
    `update users
     set display_name = $2, bio = $3
     where id = $1 and role = 'coach'
     returning id`,
    [coachId, name, bioText],
  );
  return updated[0] ? null : "Coach profile not found";
}
