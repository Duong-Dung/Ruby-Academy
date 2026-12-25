create table if not exists public.ruby_account_archive (
 user_id uuid primary key references public.ruby_profiles(id) on delete cascade,
 archived_at timestamptz not null default now()
);
create table if not exists public.ruby_reward_overrides (
 id text primary key, name text not null, cost integer not null check(cost > 0),
 icon text not null default 'gift', deleted boolean not null default false
);
create table if not exists public.ruby_announcements (
 id text primary key, title text not null, body text not null,
 created timestamptz not null default now(), active boolean not null default true
);
create table if not exists public.ruby_site_settings (
 key text primary key, value text not null
);
do $$ declare t text; begin
 foreach t in array array['ruby_account_archive','ruby_reward_overrides','ruby_announcements','ruby_site_settings'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
