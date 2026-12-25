-- Run in the Supabase SQL Editor or with supabase db push.
create table if not exists public.ruby_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 name text not null, username text not null unique,
 role text not null check (role in ('teacher','student')),
 points integer not null default 0 check (points >= 0)
);
create unique index if not exists ruby_one_teacher on public.ruby_profiles(role) where role='teacher';
create table if not exists public.ruby_sessions (
 token text primary key, user_id uuid not null references public.ruby_profiles(id) on delete cascade,
 expires timestamptz not null
);
create table if not exists public.ruby_attendance (
 user_id uuid not null references public.ruby_profiles(id) on delete cascade,
 day date not null, primary key(user_id,day)
);
create table if not exists public.ruby_completions (
 user_id uuid not null references public.ruby_profiles(id) on delete cascade,
 item text not null, score integer not null, created timestamptz not null default now(),
 primary key(user_id,item)
);
create table if not exists public.ruby_attempts (
 id uuid primary key, user_id uuid not null references public.ruby_profiles(id) on delete cascade,
 test_id text not null, answers jsonb not null, score integer not null,
 total integer not null, created timestamptz not null default now()
);
create table if not exists public.ruby_redemptions (
 id text primary key, user_id uuid not null references public.ruby_profiles(id) on delete cascade,
 reward text not null, cost integer not null check(cost > 0),
 status text not null check(status in ('pending','approved','rejected')),
 created timestamptz not null default now()
);
create table if not exists public.ruby_lessons (
 id text primary key, level text not null, title text not null, content text not null
);
create table if not exists public.ruby_tests (
 id text primary key, title text not null, level text not null, questions jsonb not null
);
create table if not exists public.ruby_files (
 id uuid primary key default gen_random_uuid(), lesson_id text not null,
 title text not null, mime text not null, storage_path text not null unique
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('ruby-materials','ruby-materials',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp']),
        ('ruby-backups','ruby-backups',false,52428800,array['application/json'])
 on conflict (id) do nothing;

-- Only the Ruby server uses these tables. No browser key can read student data.
do $$ declare t text; begin
 foreach t in array array['ruby_profiles','ruby_sessions','ruby_attendance','ruby_completions','ruby_attempts','ruby_redemptions','ruby_lessons','ruby_tests','ruby_files'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;

create or replace function public.ruby_checkin(p_user uuid,p_day date) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare n integer;
begin
 insert into ruby_attendance(user_id,day) values(p_user,p_day) on conflict do nothing;
 get diagnostics n = row_count;
 if n=1 then update ruby_profiles set points=points+5 where id=p_user; end if;
end $$;
create or replace function public.ruby_complete(p_user uuid,p_item text,p_score integer) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare n integer;
begin
 insert into ruby_completions(user_id,item,score) values(p_user,p_item,p_score) on conflict do nothing;
 get diagnostics n = row_count;
 if n=1 then update ruby_profiles set points=points+10 where id=p_user; end if;
end $$;
create or replace function public.ruby_submit_attempt(p_id uuid,p_user uuid,p_test text,p_answers jsonb,p_score integer,p_total integer)
returns public.ruby_attempts language plpgsql security definer set search_path=public,pg_temp as $$
declare a ruby_attempts;
begin
 insert into ruby_attempts(id,user_id,test_id,answers,score,total)
 values(p_id,p_user,p_test,p_answers,p_score,p_total) on conflict do nothing;
 select * into a from ruby_attempts where id=p_id;
 if a.user_id<>p_user or a.test_id<>p_test then raise exception 'Attempt conflict'; end if;
 perform ruby_complete(p_user,'quiz:'||p_test,a.score);
 return a;
end $$;
create or replace function public.ruby_redeem(p_id text,p_user uuid,p_reward text,p_cost integer) returns boolean
language plpgsql security definer set search_path=public,pg_temp as $$
declare n integer;
begin
 if p_cost<=0 then return false; end if;
 update ruby_profiles set points=points-p_cost where id=p_user and points>=p_cost;
 get diagnostics n = row_count;
 if n=0 then return false; end if;
 insert into ruby_redemptions(id,user_id,reward,cost,status) values(p_id,p_user,p_reward,p_cost,'pending');
 return true;
end $$;
create or replace function public.ruby_review(p_id text,p_status text) returns boolean
language plpgsql security definer set search_path=public,pg_temp as $$
declare r ruby_redemptions;
begin
 if p_status not in ('approved','rejected') then return false; end if;
 select * into r from ruby_redemptions where id=p_id for update;
 if not found or r.status<>'pending' then return false; end if;
 update ruby_redemptions set status=p_status where id=p_id;
 if p_status='rejected' then update ruby_profiles set points=points+r.cost where id=r.user_id; end if;
 return true;
end $$;
create or replace function public.ruby_backup_snapshot() returns jsonb
language sql security definer set search_path=public,pg_temp as $$
 select jsonb_build_object(
  'version',1,'exported_at',now(),
  'profiles',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_profiles t),'[]'::jsonb),
  'attendance',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_attendance t),'[]'::jsonb),
  'completions',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_completions t),'[]'::jsonb),
  'attempts',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_attempts t),'[]'::jsonb),
  'redemptions',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_redemptions t),'[]'::jsonb),
  'lessons',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_lessons t),'[]'::jsonb),
  'tests',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_tests t),'[]'::jsonb),
  'files',coalesce((select jsonb_agg(to_jsonb(t)) from ruby_files t),'[]'::jsonb)
 );
$$;
revoke all on function public.ruby_checkin(uuid,date), public.ruby_complete(uuid,text,integer),
 public.ruby_submit_attempt(uuid,uuid,text,jsonb,integer,integer), public.ruby_redeem(text,uuid,text,integer),
 public.ruby_review(text,text), public.ruby_backup_snapshot() from public,anon,authenticated;
grant execute on function public.ruby_checkin(uuid,date), public.ruby_complete(uuid,text,integer),
 public.ruby_submit_attempt(uuid,uuid,text,jsonb,integer,integer), public.ruby_redeem(text,uuid,text,integer),
 public.ruby_review(text,text), public.ruby_backup_snapshot() to service_role;
