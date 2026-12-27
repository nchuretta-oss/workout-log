create table if not exists structured_workouts (
  id uuid primary key,
  owner_id uuid not null references users (id) on delete cascade,
  title text not null,
  sport text not null check (sport in ('swim', 'bike', 'run', 'strength', 'other')),
  scheduled_on date,
  notes text not null default '',
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists structured_workouts_owner_idx
  on structured_workouts (owner_id, updated_at desc);

alter table program_workouts
  add column if not exists structured_workout_id uuid references structured_workouts (id) on delete set null;

alter table program_workouts
  add column if not exists steps jsonb not null default '[]'::jsonb;
