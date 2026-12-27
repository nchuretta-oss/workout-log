alter table workouts
  add column if not exists sport text not null default 'strength';

alter table workouts
  drop constraint if exists workouts_sport_check;

alter table workouts
  add constraint workouts_sport_check
  check (sport in ('swim', 'bike', 'run', 'strength', 'other'));

alter table workouts
  add column if not exists distance_meters numeric(10, 2);

alter table workouts
  add column if not exists duration_seconds integer;

alter table workouts
  add column if not exists pace_seconds integer;

alter table programs
  add column if not exists sport text not null default 'strength';

alter table programs
  drop constraint if exists programs_sport_check;

alter table programs
  add constraint programs_sport_check
  check (sport in ('swim', 'bike', 'run', 'strength', 'triathlon', 'other'));

alter table program_workouts
  add column if not exists sport text not null default 'strength';

alter table program_workouts
  drop constraint if exists program_workouts_sport_check;

alter table program_workouts
  add constraint program_workouts_sport_check
  check (sport in ('swim', 'bike', 'run', 'strength', 'other'));

create table if not exists program_follows (
  user_id uuid not null references users (id) on delete cascade,
  program_id uuid not null references programs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, program_id)
);

create index if not exists program_follows_program_idx
  on program_follows (program_id);
