-- Store form settings separately for each SmartShell club.
alter table public.settings
  add column if not exists club_id text;

update public.settings
set club_id = coalesce(nullif(club_id, ''), 'legacy')
where club_id is null or club_id = '';

alter table public.settings
  alter column club_id set not null,
  alter column club_id set default 'legacy';

alter table public.settings
  drop constraint if exists settings_pkey;

create unique index if not exists settings_club_id_uidx
  on public.settings (club_id);

insert into public.settings (id, club_id)
values (1, 'legacy')
on conflict (club_id) do nothing;

create index if not exists settings_club_id_idx
  on public.settings (club_id);
