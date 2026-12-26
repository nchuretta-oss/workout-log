alter table users
  add column if not exists display_name text not null default '';

alter table users
  add column if not exists bio text not null default '';
