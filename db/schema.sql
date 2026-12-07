-- Pashe Thakbo library schema (Supabase project "pashe-thakbo", public schema).
-- Recreates the live tables: public SELECT only (anon + authenticated), no client writes.
-- Column types the brief did not state (marked "verify") are checked against the export in db/seed/*.json.

create extension if not exists pgcrypto;

create table if not exists public.sources (
  id            uuid primary key default gen_random_uuid(),   -- verify
  title         text not null,
  publisher     text,
  url           text,
  published_on  date,
  last_checked  date,
  checked_by    text
);

create table if not exists public.abuse_types (
  code        text primary key,             -- same codes as the classifier labels; 'unclear' is not a row
  name_en     text not null,
  name_bn     text not null,
  card_order  smallint not null
);

create table if not exists public.steps (
  id          uuid primary key default gen_random_uuid(),
  abuse_code  text not null references public.abuse_types(code),
  audience    text not null check (audience in ('both', 'family')),
  age_band    text not null check (age_band in ('adult', 'under18', 'any')),
  step_order  smallint not null,
  text_en     text not null,
  text_bn     text not null,
  source_id   uuid references public.sources(id)
);

create table if not exists public.laws (
  id           uuid primary key default gen_random_uuid(),    -- verify
  abuse_code   text not null references public.abuse_types(code),
  law_name     text not null,
  section      text,
  summary_en   text,
  summary_bn   text,
  max_penalty  text,                                          -- verify
  source_id    uuid references public.sources(id),
  is_active    boolean not null default true
);

create table if not exists public.services (
  id         uuid primary key default gen_random_uuid(),      -- verify
  name_en    text not null,
  name_bn    text,
  contact    text,
  best_for   text,                                            -- verify (text or text[])
  age_band   text,                                            -- verify
  hours      text,
  source_id  uuid references public.sources(id),
  is_active  boolean not null default true
);

create table if not exists public.daily_counts (
  day    date   not null,
  event  text   not null,
  count  bigint not null default 0,
  primary key (day, event)
);

do $$
declare t text;
begin
  foreach t in array array['sources', 'abuse_types', 'steps', 'laws', 'services', 'daily_counts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;
