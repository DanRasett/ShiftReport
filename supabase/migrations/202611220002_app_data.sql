-- Additional persistent data used by the ShiftReport application.

alter table public.settings
  add column if not exists custom_shift_items jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'settings_custom_shift_items_array'
      and conrelid = 'public.settings'::regclass
  ) then
    alter table public.settings
      add constraint settings_custom_shift_items_array
      check (jsonb_typeof(custom_shift_items) = 'array');
  end if;
end $$;

create table if not exists public.inventory_checks (
  id bigint primary key,
  items jsonb not null default '[]'::jsonb,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint inventory_checks_items_array check (jsonb_typeof(items) = 'array')
);

create index if not exists inventory_checks_checked_at_idx
  on public.inventory_checks (checked_at desc);

alter table public.inventory_checks enable row level security;

drop policy if exists inventory_checks_client_compatibility on public.inventory_checks;
create policy inventory_checks_client_compatibility on public.inventory_checks
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.inventory_checks to anon, authenticated;
