create table if not exists days (
  day date primary key,
  seed integer not null,            -- today's market, shown to everyone
  first integer not null,           -- first of 100 hidden league markets, shown the next day
  salt text not null,
  commitment text not null,         -- sha256 of day:first:salt, shown at once
  created_at timestamptz not null default now()
);
create table if not exists bots (
  id text primary key,
  owner text not null unique,       -- user:<id>, or sha256 of a random cookie for a visitor without an account
  name text not null,
  bot jsonb not null,
  bot_hash text not null,
  house boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists bots_name on bots (lower(name));
create table if not exists scores (
  day date not null references days on delete cascade,
  bot_id text not null references bots on delete cascade,
  bot_hash text not null,
  points double precision[] not null,
  average double precision not null,
  error text,
  primary key (day, bot_id)
);
create table if not exists daily_scores (
  day date not null references days on delete cascade,
  owner text not null,
  name text not null,
  bot jsonb not null,
  points double precision not null,
  place integer not null,
  created_at timestamptz not null default now(),
  primary key (day, owner)
);
create table if not exists replays (
  id text primary key,
  seed integer not null,
  bot jsonb not null,
  points double precision not null,
  place integer not null,
  fingerprint text not null,
  names jsonb not null,
  curves jsonb not null,            -- thinned out, for the preview picture
  created_at timestamptz not null default now()
);
alter table replays add column if not exists events jsonb; -- only for a small market
create table if not exists traps (
  id text primary key,
  owner text not null,
  name text not null,
  events jsonb not null,            -- step, kind, value, ... See web/src/market.ts
  events_hash text not null unique,
  target_name text not null,        -- who led the league when it was set
  created_at timestamptz not null default now()
);
create table if not exists trap_scores (
  trap_id text not null references traps on delete cascade,
  bot_id text not null references bots on delete cascade,
  bot_hash text not null,
  points double precision,          -- null when the bot's code broke
  primary key (trap_id, bot_id)
);
create table if not exists hits (
  key text not null,
  slot bigint not null,
  n integer not null,
  primary key (key, slot)
);
-- The tables users, sessions, accounts and verifications belong to the sign-in library.
create table if not exists profiles (
  user_id text primary key references users on delete cascade,
  handle text unique,               -- the end of the public address
  open boolean not null default false
);
create table if not exists passes (
  user_id text not null references users on delete cascade,
  mission text not null,
  bot jsonb not null,               -- the bot that passed, checked by the server
  created_at timestamptz not null default now(),
  primary key (user_id, mission)
);
create table if not exists saved_bots (
  id text primary key,
  user_id text not null references users on delete cascade,
  name text not null,
  bot jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists saved_bots_user on saved_bots (user_id);
create table if not exists classes (
  id text primary key,
  user_id text not null references users on delete cascade, -- who runs it
  name text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists classes_user on classes (user_id);
create table if not exists class_members (
  class_id text not null references classes on delete cascade,
  user_id text not null references users on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create unique index if not exists class_members_name on class_members (class_id, lower(name));
create index if not exists class_members_user on class_members (user_id);
