-- Run only after deploying ruby-backup and storing two values in Supabase Vault:
-- ruby_project_url (https://PROJECT_REF.supabase.co)
-- ruby_backup_key (the same random secret as the Edge Function)
-- Schedule is 02:00 Vietnam time every day (19:00 UTC).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule(
  'ruby-daily-backup', '0 19 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='ruby_project_url' limit 1)
             || '/functions/v1/ruby-backup',
      headers := jsonb_build_object('Content-Type','application/json','x-ruby-backup-key',
                 (select decrypted_secret from vault.decrypted_secrets where name='ruby_backup_key' limit 1)),
      body := '{}'::jsonb
    );
  $job$
);
