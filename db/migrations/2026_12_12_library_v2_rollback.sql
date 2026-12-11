-- Rollback for 2026_12_12_library_v2.sql: puts laws, services, sources and steps back exactly as they were
-- (from the backup tables made in its step 0) and removes the added columns. ONE transaction.
-- The backup tables are kept; drop them by hand once you are sure.
begin;
do $$ begin
  if to_regclass('public.laws_backup_20261212') is null then raise exception 'no backup tables: nothing to roll back'; end if;
end $$;
alter table public.laws drop constraint if exists laws_v2_check;
alter table public.laws drop column if exists quote_bn, drop column if exists quote_en, drop column if exists source_url,
  drop column if exists verified_on, drop column if exists review_status, drop column if exists kind,
  drop column if exists age_band;
alter table public.services drop column if exists review_status;
alter table public.steps drop column if exists review_status;
delete from public.laws;
delete from public.steps;
delete from public.services;
delete from public.sources;
insert into public.sources select * from public.sources_backup_20261212;
insert into public.services select * from public.services_backup_20261212;
insert into public.steps select * from public.steps_backup_20261212;
insert into public.laws select * from public.laws_backup_20261212;
alter table public.laws alter column abuse_code set not null;
commit;
