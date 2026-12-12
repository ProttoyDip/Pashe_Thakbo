-- DRAFT, NOT APPLIED. Undo 2026_12_13_library_fixes.sql: puts the two rows back from their backups. One transaction.
begin;

update public.laws l set is_active = b.is_active
  from public.laws_backup_20261213_fixes b where l.id = b.id;
update public.sources s set checked_by = b.checked_by
  from public.sources_backup_20261213_fixes b where s.id = b.id;

commit;
-- Drop the backups by hand once you no longer need them:
-- drop table public.laws_backup_20261213_fixes; drop table public.sources_backup_20261213_fixes;
