-- INOTALONE / Digital Square
-- Run this whole script once in the Supabase SQL Editor.
-- Повторный запуск безопасен: таблицы создаются заново только если их ещё нет,
-- демо-события обновляют время старта и не затирают уже накопленные счётчики.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  room_code text not null,
  title text not null,
  preview text not null,
  description text not null default '',
  language text not null default 'global',
  starts_at timestamptz not null,
  intent_count integer not null default 0,
  participation_count integer not null default 0,
  result_hash text,
  is_featured boolean not null default false,
  is_unlisted boolean not null default false,
  hide_count_before boolean not null default false,
  created_at timestamptz not null default now(),
  constraint events_room_code_len check (room_code ~ '^\d{4}$'),
  constraint events_title_len check (char_length(title) between 1 and 100),
  constraint events_preview_len check (char_length(preview) between 1 and 250),
  constraint events_description_len check (char_length(description) <= 3000),
  constraint events_language_chk check (language in ('ru', 'en', 'global')),
  constraint events_intent_nonnegative check (intent_count >= 0),
  constraint events_presence_nonnegative check (participation_count >= 0)
);

create index if not exists events_starts_at_idx on public.events (starts_at);
create index if not exists events_room_code_idx on public.events (room_code);

create table if not exists public.intents (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now(),
  constraint intents_device_len check (char_length(device_id) between 8 and 80),
  constraint intents_event_device_unique unique (event_id, device_id)
);

create table if not exists public.participations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now(),
  constraint participations_device_len check (char_length(device_id) between 8 and 80),
  constraint participations_event_device_unique unique (event_id, device_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  reason text not null,
  details text,
  device_id text not null,
  created_at timestamptz not null default now(),
  constraint reports_reason_chk check (reason in ('spam', 'violence', 'fraud', 'other')),
  constraint reports_details_len check (details is null or char_length(details) <= 500),
  constraint reports_device_len check (char_length(device_id) between 8 and 80),
  constraint reports_event_device_unique unique (event_id, device_id)
);

alter table public.events enable row level security;
alter table public.intents enable row level security;
alter table public.participations enable row level security;
alter table public.reports enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.events to anon, authenticated;
grant insert on public.intents to anon, authenticated;
grant insert on public.participations to anon, authenticated;
grant insert on public.reports to anon, authenticated;

drop policy if exists events_select on public.events;
create policy events_select on public.events
  for select
  to anon, authenticated
  using (true);

drop policy if exists events_insert on public.events;
create policy events_insert on public.events
  for insert
  to anon, authenticated
  with check (
    intent_count = 0
    and participation_count = 0
    and result_hash is null
    and is_featured = false
  );

drop policy if exists intents_insert on public.intents;
create policy intents_insert on public.intents
  for insert
  to anon, authenticated
  with check (char_length(device_id) between 8 and 80);

drop policy if exists participations_insert on public.participations;
create policy participations_insert on public.participations
  for insert
  to anon, authenticated
  with check (char_length(device_id) between 8 and 80);

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports
  for insert
  to anon, authenticated
  with check (
    reason in ('spam', 'violence', 'fraud', 'other')
    and char_length(device_id) between 8 and 80
    and (details is null or char_length(details) <= 500)
  );

create or replace function public.increment_intent_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op is distinct from 'INSERT' then
    raise exception 'trigger only';
  end if;
  update public.events
    set intent_count = intent_count + 1
    where id = new.event_id;
  return new;
end;
$$;

create or replace function public.increment_presence_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op is distinct from 'INSERT' then
    raise exception 'trigger only';
  end if;
  update public.events
    set participation_count = participation_count + 1
    where id = new.event_id;
  return new;
end;
$$;

create or replace function public.enforce_presence_window()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_start timestamptz;
begin
  if tg_op is distinct from 'INSERT' then
    raise exception 'trigger only';
  end if;
  select starts_at into v_start
  from public.events
  where id = new.event_id;
  if v_start is null then
    raise exception 'event not found';
  end if;
  if now() < v_start or now() >= v_start + interval '15 seconds' then
    raise exception 'presence window is closed';
  end if;
  return new;
end;
$$;

drop trigger if exists intents_increment on public.intents;
create trigger intents_increment
  after insert on public.intents
  for each row
  execute function public.increment_intent_count();

drop trigger if exists participations_window on public.participations;
create trigger participations_window
  before insert on public.participations
  for each row
  execute function public.enforce_presence_window();

drop trigger if exists participations_increment on public.participations;
create trigger participations_increment
  after insert on public.participations
  for each row
  execute function public.increment_presence_count();

-- Hash payload, identical on the client:
-- {event_id}|{UTC start YYYY-MM-DDTHH:mm:ssZ}|{presence count}|INOTALONE
create or replace function public.finalize_event(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start timestamptz;
  v_existing text;
  v_count integer;
  v_payload text;
  v_hash text;
begin
  select starts_at, result_hash
    into v_start, v_existing
  from public.events
  where id = p_event_id
  for update;

  if v_start is null then
    raise exception 'event not found';
  end if;

  if v_existing is not null then
    select participation_count into v_count
    from public.events
    where id = p_event_id;
    return jsonb_build_object('hash', v_existing, 'count', v_count);
  end if;

  if now() < v_start + interval '15 seconds' then
    return null;
  end if;

  select count(*)::integer into v_count
  from public.participations
  where event_id = p_event_id;

  v_payload := p_event_id::text || '|' ||
    to_char(v_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') || '|' ||
    v_count::text || '|INOTALONE';

  v_hash := encode(extensions.digest(convert_to(v_payload, 'UTF8'), 'sha256'), 'hex');

  update public.events
    set participation_count = v_count,
        result_hash = v_hash
    where id = p_event_id;

  return jsonb_build_object('hash', v_hash, 'count', v_count);
end;
$$;

revoke all on function public.finalize_event(uuid) from public;
grant execute on function public.finalize_event(uuid) to anon, authenticated;
grant execute on function public.increment_intent_count() to anon, authenticated;
grant execute on function public.increment_presence_count() to anon, authenticated;
grant execute on function public.enforce_presence_window() to anon, authenticated;

alter table public.events replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'events'
    ) then
      alter publication supabase_realtime add table public.events;
    end if;
  end if;
end $$;

insert into public.events (
  id, room_code, title, preview, description, language, starts_at, intent_count, is_featured, is_unlisted, hide_count_before
) values
(
  '11111111-1111-4111-8111-111111111111',
  '2024',
  'Тишина на одну секунду',
  'В одну и ту же секунду нажимаем «Я здесь». Без имён и без ленты.',
  'Главное событие дня на цифровой площади. Нажмите «Я в деле», добавьте минуту в календарь и вернитесь к таймеру. В момент X кнопка «Я ЗДЕСЬ» горит 15 секунд. После этого площадь показывает число и SHA-256 отпечаток итога.',
  'ru',
  now() + interval '3 hours',
  128,
  true,
  false,
  false
),
(
  '22222222-2222-4222-8222-222222222222',
  '0000',
  'Square check',
  'A live demo. Moment X arrives in a few minutes so you can press I AM HERE.',
  'Use this event to test the 15-second window. Count me in first, then press I AM HERE while the button is pulsing. The presence counter updates through Realtime.',
  'global',
  now() + interval '4 minutes',
  0,
  false,
  false,
  false
),
(
  '33333333-3333-4333-8333-333333333333',
  '4242',
  'A minute we share',
  'No profiles. One agreed minute. Count me in, then I am here.',
  'An English-language gathering. Share the link or the QR code. Parallel events in the same five-minute slot are allowed. The square counts presence, not opinions.',
  'en',
  now() + interval '26 hours',
  42,
  false,
  false,
  false
),
(
  '44444444-4444-4444-8444-444444444444',
  '8888',
  'One square, many cities',
  'The same second in different time zones. Bring a link, not a name.',
  'A global gathering. People can stand on the square without sharing a city or an account. When the window closes, the outcome is sealed with SHA-256.',
  'global',
  now() + interval '3 days',
  17,
  false,
  false,
  false
)
on conflict (id) do update
set
  room_code = excluded.room_code,
  title = excluded.title,
  preview = excluded.preview,
  description = excluded.description,
  language = excluded.language,
  starts_at = excluded.starts_at,
  is_featured = excluded.is_featured;
