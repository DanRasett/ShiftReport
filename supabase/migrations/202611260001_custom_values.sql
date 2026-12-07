alter table public.reports
  add column if not exists custom_values jsonb not null default '{}'::jsonb;

alter table public.reports
  drop constraint if exists reports_custom_values_object;

alter table public.reports
  add constraint reports_custom_values_object
  check (jsonb_typeof(custom_values) = 'object');
