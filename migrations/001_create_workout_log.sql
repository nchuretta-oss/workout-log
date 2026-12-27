create table if not exists visitors (
  id uuid primary key,
  preferred_weight_unit text not null default 'lb' check (preferred_weight_unit in ('lb', 'kg')),
  created_at timestamptz not null default now()
);

create table if not exists workouts (
  id uuid primary key,
  visitor_id uuid not null references visitors (id) on delete cascade,
  performed_on date not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workouts_visitor_performed_idx
  on workouts (visitor_id, performed_on desc, created_at desc);

create table if not exists workout_exercises (
  id uuid primary key,
  workout_id uuid not null references workouts (id) on delete cascade,
  name text not null,
  position integer not null,
  notes text not null default ''
);

create index if not exists workout_exercises_workout_idx
  on workout_exercises (workout_id, position);

create table if not exists workout_sets (
  id uuid primary key,
  exercise_id uuid not null references workout_exercises (id) on delete cascade,
  position integer not null,
  reps integer,
  weight numeric(8, 2),
  weight_unit text not null default 'lb' check (weight_unit in ('lb', 'kg')),
  duration_seconds integer,
  constraint workout_sets_has_metric check (
    reps is not null or weight is not null or duration_seconds is not null
  )
);

create index if not exists workout_sets_exercise_idx
  on workout_sets (exercise_id, position);
