-- Run once against the database behind DATABASE_URL (Vercel Postgres / Neon).
-- psql "$DATABASE_URL" -f server/schema.sql

create table if not exists loom_boards (
  id text primary key,
  user_id text not null,
  name text not null,
  data jsonb not null,
  rev integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists loom_boards_user_updated_idx
  on loom_boards (user_id, updated_at desc);

-- (Older installs may still have loom_agent_runs. Ideas now runs on the device with the user's own
-- AI provider, so the table is unused and can be dropped.)

-- Boards are isolated per Clerk user id; the API scopes every query by
-- user_id and never trusts an id from the client.
