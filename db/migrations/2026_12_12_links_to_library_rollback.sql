-- Rollback for 2026_12_12_links_to_library.sql. Removes only the link rows (laws, services and steps reference other
-- sources rows, so the table is not rewritten), then the two columns. The backup table sources_backup_20261212_links stays for reference.
begin;
delete from public.sources where id in ('090ea8a3-b7d2-5bc9-a88e-725a36cf92a0', '6752e21b-d731-5ae8-8abc-bedbc6546031', '7e945e92-708b-5f6b-bff3-aecd532dfc0e', 'f85b628f-9e1c-5b00-b503-7eb238b176d5', '5ac10621-fc85-58c9-8319-7e75a5b0d689', '7a622ad6-ea50-5b01-bcae-51c54c7356dc', '2e4d46bf-2ba9-529e-9a66-4a127fc9faa0', 'c7514007-5e36-5d2f-9db6-b9231fdc993c', 'aaf4c386-448a-5ca9-ac5d-f433b311249d', '72c8ef87-1be5-5690-a6e2-4763bbf3cba5', '87cdc556-610f-56de-b53e-0d0e245f7eb0', 'ba059dde-0d03-5f96-983e-8e3707cb9030', '04873e67-1508-5892-801c-8d48aeb0c77c', 'f98e71d7-938b-5c4e-87b3-6e297a1098b0', 'f27fe71e-1efc-5c35-8a30-d3ceb2bbacda', '2b3955ee-a17f-5f32-9f8b-87f5fcd1b8e8', '17000d42-f287-5667-8635-b19f37b0a8b5', '89ac8cf9-ab13-52c3-b70b-b61c34770b0e', '1ae8b8da-c3e7-5450-95a6-e4a6adb2e08b');
alter table public.sources drop constraint if exists sources_review_status_check;
alter table public.sources drop column if exists is_active, drop column if exists review_status;
commit;
