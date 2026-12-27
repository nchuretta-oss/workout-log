create table if not exists users (
  id uuid primary key,
  username text not null,
  password_hash text not null,
  role text not null default 'user' check (role in ('user', 'developer', 'coach', 'athlete')),
  visitor_id uuid not null unique references visitors (id),
  created_at timestamptz not null default now()
);

create unique index if not exists users_username_lower_idx
  on users (lower(username));

create table if not exists sessions (
  id uuid primary key,
  user_id uuid not null references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_idx
  on sessions (user_id, expires_at desc);

alter table workouts
  add column if not exists user_id uuid references users (id);

create index if not exists workouts_user_performed_idx
  on workouts (user_id, performed_on desc, created_at desc);

create table if not exists programs (
  id uuid primary key,
  created_by uuid not null references users (id),
  title text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programs_created_by_idx
  on programs (created_by, updated_at desc);

create table if not exists program_workouts (
  id uuid primary key,
  program_id uuid not null references programs (id) on delete cascade,
  position integer not null,
  title text not null,
  notes text not null default ''
);

create index if not exists program_workouts_program_idx
  on program_workouts (program_id, position);

create table if not exists courses (
  id uuid primary key,
  created_by uuid not null references users (id),
  title text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists courses_created_by_idx
  on courses (created_by, updated_at desc);

create table if not exists course_lessons (
  id uuid primary key,
  course_id uuid not null references courses (id) on delete cascade,
  position integer not null,
  title text not null,
  body text not null default ''
);

create index if not exists course_lessons_course_idx
  on course_lessons (course_id, position);

-- Ready for later coach-athlete linking. No linking flow is built yet.
create table if not exists coach_athlete_links (
  id uuid primary key,
  coach_user_id uuid not null references users (id) on delete cascade,
  athlete_user_id uuid not null references users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'active', 'ended')),
  created_at timestamptz not null default now(),
  unique (coach_user_id, athlete_user_id)
);

create index if not exists coach_athlete_links_coach_idx
  on coach_athlete_links (coach_user_id, status);

create index if not exists coach_athlete_links_athlete_idx
  on coach_athlete_links (athlete_user_id, status);
