-- DRAFT, NOT APPLIED. Review, then apply by hand (Supabase SQL editor or `supabase db push`).
-- Why: public.bump(ev text) is SECURITY DEFINER and executable by anon, so anyone holding the public anon key can
-- insert any event name of any length into daily_counts, every call. The gateway already sends only 4 names
-- (api/library.py COUNT_EVENTS), but the anon key is public, so the database must enforce it too.
--
-- Live state read on 8 Dec (read-only):
--   bump(ev): insert into daily_counts(day, event, count) values (current_date, ev, 1) on conflict do update +1
--   grants: EXECUTE to anon, authenticated, service_role, postgres, PUBLIC
--   daily_counts rows: one event, 'visit' (1 day, total 1); no code in the repo sends it
--
-- Effect: unknown names and names over 32 chars are ignored (no error, so a client cannot probe the list);
-- each (day, event) stops counting at 1,000,000 so a flood of allowlisted names cannot grow a number forever.

begin;

create or replace function public.bump(ev text)
returns void
language sql
security definer
set search_path to 'public'
as $$
  insert into public.daily_counts(day, event, count)
  select current_date, ev, 1
  where length(ev) <= 32
    and ev in ('chat_turn', 'danger_shown', 'plan_shown', 'complaint_drafted', 'visit')
  on conflict (day, event) do update
    set count = public.daily_counts.count + 1
    where public.daily_counts.count < 1000000;
$$;

-- The same rule on the table, in case anything else ever writes to it. All current rows already pass.
alter table public.daily_counts drop constraint if exists daily_counts_event_allowed;
alter table public.daily_counts
  add constraint daily_counts_event_allowed
  check (length(event) <= 32
         and event in ('chat_turn', 'danger_shown', 'plan_shown', 'complaint_drafted', 'visit'));

-- anon keeps EXECUTE: the gateway calls bump with the anon key and never with a service key.
revoke execute on function public.bump(text) from public;
grant execute on function public.bump(text) to anon, authenticated, service_role;

commit;

-- Rollback (restores the 8 Dec definition):
-- begin;
-- alter table public.daily_counts drop constraint if exists daily_counts_event_allowed;
-- create or replace function public.bump(ev text) returns void language sql security definer
--   set search_path to 'public' as $$
--   insert into public.daily_counts(day, event, count) values (current_date, ev, 1)
--   on conflict (day, event) do update set count = public.daily_counts.count + 1; $$;
-- grant execute on function public.bump(text) to public;
-- commit;
