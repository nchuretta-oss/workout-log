alter table users
  add column if not exists email text;

create unique index if not exists users_email_lower_idx
  on users (lower(email))
  where email is not null and email <> '';
