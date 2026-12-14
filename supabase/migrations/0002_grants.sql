-- Fix privileges for the server-side secret key (service_role).
-- Run this once in Supabase Dashboard -> SQL Editor after 0001_init.sql.

grant usage on schema public to service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant all privileges on sequences to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;

-- Extra safety: allow service_role explicitly even if a project does not
-- give it bypassrls by default.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'restaurant',
    'users',
    'dining_tables',
    'table_sessions',
    'categories',
    'menu_items',
    'orders',
    'order_number_counters',
    'idempotency_keys',
    'print_logs'
  ]
  loop
    execute format('drop policy if exists service_role_all on public.%I', table_name);
    execute format(
      'create policy service_role_all on public.%I for all to service_role using (true) with check (true)',
      table_name
    );
  end loop;
end $$;
