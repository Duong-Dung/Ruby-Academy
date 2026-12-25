-- Run after the migration in a disposable test database.
insert into auth.users values ('11111111-1111-4111-8111-111111111111');
insert into ruby_profiles(id,name,username,role) values ('11111111-1111-4111-8111-111111111111','Test Student','student','student');
select ruby_checkin('11111111-1111-4111-8111-111111111111','2026-12-25');
select ruby_checkin('11111111-1111-4111-8111-111111111111','2026-12-25');
select ruby_submit_attempt('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111','starters','[1,0,0]',3,3);
select ruby_submit_attempt('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111','starters','[1,0,0]',3,3);
select ruby_redeem('reward1','11111111-1111-4111-8111-111111111111','sticker',10);
select ruby_review('reward1','rejected');
do $$ begin
 if (select points from ruby_profiles where username='student')<>15 then raise exception 'Points mismatch'; end if;
 if (select count(*) from ruby_attempts)<>1 then raise exception 'Duplicate attempt'; end if;
 if has_function_privilege('anon','public.ruby_backup_snapshot()','execute') then raise exception 'Backup exposed'; end if;
 if has_table_privilege('authenticated','public.ruby_profiles','select') then raise exception 'Profiles exposed'; end if;
end $$;
