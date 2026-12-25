create table if not exists public.ruby_student_academic (
 user_id uuid primary key references public.ruby_profiles(id) on delete cascade,
 school_grade text not null default '', school_year text not null default '',
 updated_at timestamptz
);
alter table public.ruby_student_academic enable row level security;
revoke all on public.ruby_student_academic from public, anon, authenticated;
grant all on public.ruby_student_academic to service_role;
