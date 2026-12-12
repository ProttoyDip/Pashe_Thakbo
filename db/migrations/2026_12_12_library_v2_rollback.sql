-- Rollback for 2026_12_12_library_v2.sql: puts laws, services, sources and steps back exactly as they were
-- (from the backup tables made in its step 0) and removes the added columns. ONE transaction.
-- WARNING: this replaces all four tables with their 12 Dec backups. Any row added or edited since then (other
-- than by library_v2 itself), e.g. the links_to_library sources or a reviewer's change, would be lost, so the
-- pre-check below refuses. To roll back anyway, add this line right after `begin;`:
--   select set_config('pashe.force_rollback', 'on', true);
-- The backup tables are kept; drop them by hand once you are sure.
begin;
do $$ declare n int; forced bool := coalesce(current_setting('pashe.force_rollback', true), '') = 'on'; begin
  if to_regclass('public.laws_backup_20261212') is null then raise exception 'no backup tables: nothing to roll back'; end if;
  select count(*) into n from (select id::text, to_jsonb(x) - array['quote_bn', 'quote_en', 'source_url', 'verified_on', 'review_status', 'kind', 'age_band', 'is_active'] j from public.laws x) cur
    full join (select id::text, to_jsonb(b) - array['quote_bn', 'quote_en', 'source_url', 'verified_on', 'review_status', 'kind', 'age_band', 'is_active'] j from public.laws_backup_20261212 b) bak using (id)
    where id not in ('051715c3-b2ef-58c8-86ae-e7e1a2040e35', '0c201b3b-9bd5-5b0a-ad6a-41c4a93096c9', '163d5038-d9a4-55ec-966b-55f1321d15b8', '1864d89c-0811-53cd-b0b8-d408d3a49a57', '194e5108-5e28-5c6e-8aca-c5f6c71929dd', '2c13383d-40d2-5639-ad57-a731576b13a6', '3515e0a7-a3b9-5b8c-88b0-bcbb9dcac85d', '3b142177-77ed-51a6-a582-bb49116163ee', '3d6d13e3-7160-525e-abb9-34eca27044ee', '3e136c5b-e378-5b22-8e91-d8e24e162d72', '3e85ef1f-2663-51f9-a649-09ac72212c0f', '4738fe23-f7a4-51b0-98a8-99cfc59d771b', '48a86dea-0f90-5a78-b7c3-4163d2382eba', '4c41a98a-a5a8-504d-89ec-3e7fc1eb81fc', '517a9e2e-1535-54ea-b485-e27f933b7e72', '5cac2e8b-f034-581f-adcd-fad8eb968572', '60fa0a76-71a0-561a-b523-1899398153ad', '63515c09-3b91-5ef3-8b85-e615ec1172d4', '6a496784-bbae-55a6-8a7a-b3e5ee426195', '6e3a7b74-99d4-5a32-8ef3-f28cd98b6cd5', '6e9128cd-12cb-5858-97c3-7e1a6f1e2f0b', '7099d51e-571f-599f-89e2-b4be5db272fc', '7451fa08-6e2d-5c13-8dd1-009e9a1a900a', '74ae6b7b-2a61-5085-8e4a-fa7306b2ca70', '818aa0ea-feed-58f6-9230-cc1af14820e6', '8270b99c-e46d-509e-8836-34d6c3cbe38e', '831df1b0-34ab-54f7-9839-12208eb782b4', '851e143d-5ff7-5080-ba78-cd6d8083f57a', '86e5d154-4203-5dcc-8ca8-9502d08c6b19', '89543b65-5109-5fb1-9e52-fe95a45b91f0', '8a1d392e-c7f9-5d06-b3dc-9b0f628f781b', '8bb1c7e0-1c71-53e9-8903-a75eb7371e8b', '8bcfff29-26f1-53c3-81cf-662dfc3da648', '8c3791b0-a66f-5f7b-9d22-b653c83e12f4', '8db1060a-d62e-5999-91ad-3d607a9bfa24', '93faad04-02fa-5a91-b300-069db726f5e8', '9b60f9a7-533c-55cd-9793-81b8ebf40ae8', '9b8a7d89-00c8-5dd6-b6c6-283138c5295a', '9e2c82d7-4c6b-5086-9a5d-052cf75a3317', 'ae79626f-bf65-5001-a51c-bc4adee280d7', 'afc0bfcb-ae14-53f5-bdef-8636a9012882', 'b644bcf5-10e5-5279-9800-3eb42116775d', 'ba130a81-d37c-53ab-aa76-177bed280692', 'ba55952d-4cda-5f16-a70a-7c3909a06d48', 'ba93a881-9c79-5e6c-ba32-dea8d2619400', 'c263f801-b918-54c1-aaad-18f364e6f2e8', 'c69a0a1f-ab3d-533d-b0e7-9927e2e67268', 'c7df061d-95fb-5018-bf90-5501fbda66e4', 'cd5f599e-9e08-556e-b9c0-bae81234d0e1', 'cdabb6d5-c014-586d-aab8-dc6a1d0ff9ec', 'd2602a19-820c-50d7-9052-863164ce2318', 'd38f51b1-f20f-5693-b6ba-08251f53bc0a', 'd478169a-e944-504b-8603-59a8a471a5aa', 'da105022-dcd4-5b08-a184-48deb2a0bb9c', 'e62c69ce-8ad0-5b7c-97f4-d7e716c3c535', 'ecc2a99e-216a-54e9-9ca0-3148505a2b2f', 'ece709b4-e846-581f-9149-823350646eaf', 'f048267c-c33b-596d-8b99-4029ac9e419e', 'f2c167a5-cc0d-54c1-934a-5f64e07c2831', 'f87984d9-3b54-5ab3-b10b-d4075f753752', 'fc03917d-7cdf-5fa3-b658-3c8e222879d3', 'fd1e7080-c399-50d8-b3a0-9bb164f3973c') and cur.j is distinct from bak.j;
  if n > 0 and not forced then raise exception 'rollback refused: % laws rows changed since the backup (not by library_v2); set pashe.force_rollback to override', n; end if;
  select count(*) into n from (select id::text, to_jsonb(x) - array['review_status'] j from public.steps x) cur
    full join (select id::text, to_jsonb(b) - array['review_status'] j from public.steps_backup_20261212 b) bak using (id)
    where id not in ('1f801525-6fd7-4912-9aba-569a4f0488d4', '356ced89-fab0-440e-b3b6-e9b8372df120', '3a31dc61-8d46-45e0-a38d-bd7d6e487b51', '630bfea9-ce3c-47dc-9c9b-0bb0bfe501d0', '7932599b-7d8e-41f8-bace-fc6407e53cc1', '8c5a6ac6-f0b0-45bd-96a2-1e215e4a173a', '8d8ed3ec-e612-4ff9-821c-ec9c76dba773', '915ba5e5-da4a-4eee-af7a-986981a505d4', '9f927b5d-22e0-4fac-8043-b601e54025be', 'deb03fd1-4edd-4ef4-9042-03e6d1d87e95') and cur.j is distinct from bak.j;
  if n > 0 and not forced then raise exception 'rollback refused: % steps rows changed since the backup (not by library_v2); set pashe.force_rollback to override', n; end if;
  select count(*) into n from (select id::text, to_jsonb(x) - array['review_status'] j from public.services x) cur
    full join (select id::text, to_jsonb(b) - array['review_status'] j from public.services_backup_20261212 b) bak using (id)
    where id not in ('064dd7e6-de0b-5dfc-9139-83de72391878', 'b1118778-947b-5522-bf75-b4c5e7aed997', 'c5df2b4d-c9aa-5ba7-a27b-664d7079e5c7', 'c8eccdc9-f1aa-49ba-b8cf-af03521b7b1e') and cur.j is distinct from bak.j;
  if n > 0 and not forced then raise exception 'rollback refused: % services rows changed since the backup (not by library_v2); set pashe.force_rollback to override', n; end if;
  select count(*) into n from (select id::text, to_jsonb(x) - array['is_active', 'review_status'] j from public.sources x) cur
    full join (select id::text, to_jsonb(b) - array['is_active', 'review_status'] j from public.sources_backup_20261212 b) bak using (id)
    where id not in ('072f3362-0a0b-5d88-9b1b-b2b3d9620b0b', '0f9e7eb6-2723-5f50-b34b-86a16183df9e', '13dacb22-f217-5590-9538-85955ee75705', '2e2d434e-90f9-5c05-9654-0534c134c463', '3d217faf-f8bb-545d-82ab-6280d5db2ceb', '3f4a18c0-9ddb-5eb1-98aa-8dd3bbc3e49c', '448ebdf5-5bff-5626-82ca-59ec993d198a', '8482e0d7-e03f-5440-a66c-29d752596cf8', '86b07c6f-1c73-5095-be04-539064d0ebdf', '9d3a5357-fd3f-591a-ad0c-44d0ee41082c', 'a27e228f-94b1-574c-a1fb-7cdd51edeee3', 'c8103edd-215f-578f-98d7-9c33941c006a', 'c8e6c97b-3251-5674-a002-6589ff06d71f', 'db4c6c0d-3a5b-55ba-a154-1343f65f307e', 'eb180bf7-1498-5619-83e0-8a0cc93fe512', 'eb37ec93-efc7-577d-9044-42ea79925ee8') and cur.j is distinct from bak.j;
  if n > 0 and not forced then raise exception 'rollback refused: % sources rows changed since the backup (not by library_v2); set pashe.force_rollback to override', n; end if;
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
