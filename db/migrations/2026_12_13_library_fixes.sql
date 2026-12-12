-- DRAFT, NOT APPLIED. Library fixes from the 13 Dec review (Graphify F1, F7). Review, then apply by hand (Supabase SQL editor).
-- F1: the Personal Data Protection Act s13(2)(ঘ) row under fake_profile is switched off (an erasure right against
--     the data holder, not an offence; it stays under doxxing). The row is kept, only is_active changes.
-- F7: the Google location-sharing link's checked_by records that its content was confirmed (the in-code URL
--     support.google.com/maps/answer/7326816 redirects to the canonical accounts/answer/9363497).
-- ONE transaction, idempotent (safe to run twice). Undo: 2026_12_13_library_fixes_rollback.sql
begin;

-- 0. backups of the two rows this changes (before any change; a re-run keeps the first copy)
create table if not exists public.laws_backup_20261213_fixes as
  select * from public.laws where id = 'd38f51b1-f20f-5693-b6ba-08251f53bc0a';
create table if not exists public.sources_backup_20261213_fixes as
  select * from public.sources where id = '7a622ad6-ea50-5b01-bcae-51c54c7356dc';
alter table public.laws_backup_20261213_fixes enable row level security;
alter table public.sources_backup_20261213_fixes enable row level security;
revoke all on public.laws_backup_20261213_fixes from anon, authenticated;
revoke all on public.sources_backup_20261213_fixes from anon, authenticated;

-- 1. F1: fake_profile / Personal Data Protection Act 2026 s13(2)(ঘ) off (id = uuid5 'pashe-thakbo/law/fake_profile/1692/13(2)(ঘ)')
update public.laws set is_active = false
  where id = 'd38f51b1-f20f-5693-b6ba-08251f53bc0a' and is_active;

-- 2. F7: what was checked on the location-sharing page
update public.sources
  set checked_by = 'content confirmed 2026-12-12: Manage your Location Sharing settings (canonical accounts/answer/9363497)'
  where id = '7a622ad6-ea50-5b01-bcae-51c54c7356dc';

-- 3. guard: both rows exist and carry the new values; the doxxing s13(2)(ঘ) row is untouched
do $$ begin
  if (select count(*) from public.laws where id = 'd38f51b1-f20f-5693-b6ba-08251f53bc0a' and not is_active) <> 1 then
    raise exception 'library_fixes: fake_profile s13(2)(ঘ) row missing or still active';
  end if;
  if (select count(*) from public.laws where abuse_code = 'doxxing' and section = 's13(2)(ঘ)' and is_active) <> 1 then
    raise exception 'library_fixes: the doxxing s13(2)(ঘ) row must stay active';
  end if;
  if (select count(*) from public.sources where id = '7a622ad6-ea50-5b01-bcae-51c54c7356dc'
      and checked_by like 'content confirmed 2026-12-12:%') <> 1 then
    raise exception 'library_fixes: location-sharing source missing';
  end if;
end $$;

commit;
