-- Halfpast, in its own schema: the Supabase project is shared by the portfolio's apps.
create extension if not exists btree_gist with schema extensions;
create schema if not exists halfpast;
grant usage on schema halfpast to anon, authenticated, service_role;

-- Whoever takes bookings. The slug is their public link: /with/slug.
create table halfpast.hosts (
  id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{1,38})[a-z0-9]$'),
  name text not null check (char_length(name) between 1 and 60),
  timezone text not null,
  created_at timestamptz not null default now()
);
-- When a host is free each week, in their own timezone. 0 is Sunday; a day may have more than one stretch.
create table halfpast.hours (
  host_id uuid not null references halfpast.hosts (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  starts time not null,
  ends time not null check (ends > starts),
  primary key (host_id, weekday, starts)
);
create table halfpast.days_off (
  host_id uuid not null references halfpast.hosts (id) on delete cascade,
  day date not null,
  primary key (host_id, day)
);
create table halfpast.kinds (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null default auth.uid() references halfpast.hosts (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  about text not null default '' check (char_length(about) <= 300),
  minutes smallint not null check (minutes between 10 and 480),
  -- Kept free before and after.
  gap smallint not null default 0 check (gap between 0 and 120),
  place text not null default '' check (char_length(place) <= 120),
  is_open boolean not null default true,
  created_at timestamptz not null default clock_timestamp()
);
create table halfpast.bookings (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references halfpast.hosts (id) on delete cascade,
  kind_id uuid references halfpast.kinds (id) on delete set null,
  -- As they were when it was booked, whatever happens to the kind later.
  title text not null,
  place text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  guest_name text not null check (char_length(guest_name) between 1 and 60),
  guest_email text not null check (char_length(guest_email) between 3 and 254),
  note text not null default '' check (char_length(note) <= 500),
  is_cancelled boolean not null default false,
  -- The guest's own link, to see or cancel it. Never shown to anyone else.
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Two people can press the same time at once: the database takes only the first.
  constraint no_overlap exclude using gist (host_id with =, tstzrange(starts_at, ends_at) with &&) where (not is_cancelled)
);
create index kinds_host_id_idx on halfpast.kinds (host_id, created_at);
create index bookings_host_id_idx on halfpast.bookings (host_id, starts_at);
create index bookings_kind_id_idx on halfpast.bookings (kind_id);

alter table halfpast.hosts enable row level security;
alter table halfpast.hours enable row level security;
alter table halfpast.days_off enable row level security;
alter table halfpast.kinds enable row level security;
alter table halfpast.bookings enable row level security;

-- A host reaches only their own. Visitors reach nothing here: the functions below tell them what they may know.
grant select, update (slug, name, timezone) on halfpast.hosts to authenticated;
grant select on halfpast.hours, halfpast.days_off to authenticated;
grant insert (host_id, day), delete on halfpast.days_off to authenticated;
grant select, delete, insert (title, about, minutes, gap, place, is_open), update (title, about, minutes, gap, place, is_open) on halfpast.kinds to authenticated;
grant select, update (is_cancelled) on halfpast.bookings to authenticated;
grant all on all tables in schema halfpast to service_role;

create policy "Hosts see themselves" on halfpast.hosts for select to authenticated using (id = (select auth.uid()));
create policy "Hosts change themselves" on halfpast.hosts for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "Hosts see their hours" on halfpast.hours for select to authenticated using (host_id = (select auth.uid()));
create policy "Hosts keep their days off" on halfpast.days_off for all to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy "Hosts keep their kinds" on halfpast.kinds for all to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy "Hosts see their bookings" on halfpast.bookings for select to authenticated using (host_id = (select auth.uid()));
create policy "Hosts cancel their bookings" on halfpast.bookings for update to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()) and is_cancelled);

create function halfpast.check_timezone() returns trigger language plpgsql set search_path = '' as $$
begin
  perform now() at time zone new.timezone;
  return new;
exception when others then
  raise exception 'Unknown timezone' using errcode = '22023';
end $$;
create trigger check_timezone before insert or update of timezone on halfpast.hosts for each row execute function halfpast.check_timezone();

-- The person's own place, made the first time they come: weekdays from nine to five, and a half-hour call to start with.
create function halfpast.open_host(name text, timezone text, first_kind text) returns halfpast.hosts
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  mine halfpast.hosts;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into mine from halfpast.hosts h where h.id = me;
  if found then return mine; end if;
  insert into halfpast.hosts (id, slug, name, timezone)
  values (me, left(replace(gen_random_uuid()::text, '-', ''), 10), btrim(open_host.name), open_host.timezone) returning * into mine;
  insert into halfpast.hours select me, day, '09:00', '17:00' from generate_series(1, 5) day;
  insert into halfpast.kinds (host_id, title, minutes) values (me, first_kind, 30);
  return mine;
end $$;

-- All the hours at once: [{weekday, starts, ends}].
create function halfpast.save_hours(hours jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if jsonb_array_length(hours) > 28 then raise exception 'Too many hours' using errcode = '54000'; end if;
  delete from halfpast.hours h where h.host_id = me;
  insert into halfpast.hours (host_id, weekday, starts, ends)
  select me, h.weekday, h.starts, h.ends from jsonb_to_recordset(save_hours.hours) h (weekday smallint, starts time, ends time);
  if exists (
    select 1 from halfpast.hours a join halfpast.hours b
      on a.host_id = me and b.host_id = me and a.weekday = b.weekday and a.starts < b.starts and b.starts < a.ends
  ) then raise exception 'Hours overlap' using errcode = '23P01'; end if;
end $$;

-- What anyone with the link sees of a host.
create function halfpast.get_host(slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', h.name, 'timezone', h.timezone, 'kinds', coalesce((
    select jsonb_agg(jsonb_build_object('id', k.id, 'title', k.title, 'about', k.about, 'minutes', k.minutes, 'place', k.place) order by k.created_at)
    from halfpast.kinds k where k.host_id = h.id and k.is_open), '[]'))
  from halfpast.hosts h where h.slug = lower(get_host.slug);
$$;

-- The free times of a kind on `days` days from `first`, by the host's calendar. From two hours from now, and three months ahead at most.
create function halfpast.get_times(kind uuid, first date, days integer) returns setof timestamptz
language sql stable security definer set search_path = '' as $$
  select t.starts_at
  from halfpast.kinds k
  join halfpast.hosts h on h.id = k.host_id
  cross join lateral generate_series(first, first + least(days, 42) - 1, interval '1 day') d (day)
  join halfpast.hours o on o.host_id = h.id and o.weekday = extract(dow from d.day)
  cross join lateral generate_series(
    d.day::date + o.starts, d.day::date + o.ends - make_interval(mins => k.minutes), make_interval(mins => greatest(15, least(k.minutes, 60)))
  ) s (wall)
  cross join lateral (select s.wall at time zone h.timezone as starts_at) t
  where k.id = kind and k.is_open
    and t.starts_at between now() + interval '2 hours' and now() + interval '92 days'
    and not exists (select 1 from halfpast.days_off f where f.host_id = h.id and f.day = d.day::date)
    and not exists (
      select 1 from halfpast.bookings b where b.host_id = h.id and not b.is_cancelled
        and tstzrange(b.starts_at, b.ends_at) && tstzrange(t.starts_at - make_interval(mins => k.gap), t.starts_at + make_interval(mins => k.minutes + k.gap))
    )
  order by 1;
$$;

create function halfpast.book(kind uuid, starts_at timestamptz, name text, email text, note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  k halfpast.kinds;
  made uuid;
begin
  select * into k from halfpast.kinds where id = book.kind and is_open;
  if not found then raise exception 'Not open' using errcode = 'P0002'; end if;
  if (select count(*) from halfpast.bookings b where b.host_id = k.host_id and b.created_at > now() - interval '1 day') >= 60 then
    raise exception 'Too many bookings today' using errcode = '54000';
  end if;
  if not exists (
    select 1 from halfpast.hosts h, halfpast.get_times(k.id, (book.starts_at at time zone h.timezone)::date, 1) t where h.id = k.host_id and t = book.starts_at
  ) then raise exception 'That time is taken' using errcode = '23P01'; end if;
  insert into halfpast.bookings (host_id, kind_id, title, place, starts_at, ends_at, guest_name, guest_email, note)
  values (k.host_id, k.id, k.title, k.place, book.starts_at, book.starts_at + make_interval(mins => k.minutes), btrim(book.name), lower(btrim(book.email)), btrim(book.note))
  returning token into made;
  return made;
end $$;

-- A booking, for whoever holds its link.
create function halfpast.get_booking(token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('host', h.name, 'title', b.title, 'place', b.place, 'startsAt', b.starts_at, 'endsAt', b.ends_at,
    'guest', b.guest_name, 'isCancelled', b.is_cancelled)
  from halfpast.bookings b join halfpast.hosts h on h.id = b.host_id where b.token = get_booking.token;
$$;
create function halfpast.cancel_booking(token uuid) returns void
language sql security definer set search_path = '' as $$
  update halfpast.bookings b set is_cancelled = true where b.token = cancel_booking.token and b.starts_at > now();
$$;

-- Sample data for someone trying the app without an account. Once each.
create function halfpast.fill_demo(language text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  ar boolean := language = 'ar';
  call uuid; plan uuid;
  day date := (now() at time zone 'UTC')::date;
  n integer := 0;
  g record;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if exists (select 1 from halfpast.hosts where id = me) then return; end if;
  perform halfpast.open_host(case when ar then 'كريم منصور' else 'Sam Keller' end, 'UTC', case when ar then 'مكالمة تعارف' else 'Quick hello' end);
  update halfpast.hosts set slug = 'demo-' || left(replace(me::text, '-', ''), 10) where id = me;
  update halfpast.kinds set about = case when ar then 'نتعرف ونرى هل يمكنني المساعدة.' else 'We meet, and see if I can help.' end, place = case when ar then 'مكالمة فيديو' else 'Video call' end where host_id = me returning id into call;
  insert into halfpast.kinds (host_id, title, about, minutes, gap, place) values (me,
    case when ar then 'جلسة تخطيط' else 'Planning session' end,
    case when ar then 'ساعة ونصف على مشروعك، ومعك خطة مكتوبة في آخرها.' else 'Ninety minutes on your project, with a written plan at the end.' end, 90, 15,
    case when ar then 'المكتب، الدور الثالث' else 'My office, third floor' end) returning id into plan;
  insert into halfpast.kinds (host_id, title, minutes, place, is_open) values (me, case when ar then 'مراجعة سريعة' else 'Second look' end, 15, case when ar then 'مكالمة' else 'Phone' end, false);
  for g in select * from (values
    ('Omar Farid', 'عمر فريد', 'omar@example.com', 'I have two questions about pricing.', 'عندي سؤالان عن الأسعار.', 10, 30, true),
    ('Kenji Mori', 'كينجي موري', 'kenji@example.com', '', '', 13, 90, false),
    ('Luis Ortega', 'لويس أورتيغا', 'luis@example.com', 'Can we go through the first draft?', 'هل نراجع المسودة الأولى؟', 9, 90, false),
    ('Adam Novak', 'آدم نوفاك', 'adam@example.com', '', '', 14, 30, true),
    ('Tomas Berg', 'توماس بيرغ', 'tomas@example.com', 'Bringing my business partner.', 'سيأتي معي شريكي.', 11, 30, true)
  ) v (name, name_ar, email, note, note_ar, hour, minutes, is_call) loop
    -- One on each of the next working days, two on the second.
    if n <> 2 then loop day := day + 1; exit when extract(dow from day) between 1 and 5; end loop; end if;
    n := n + 1;
    insert into halfpast.bookings (host_id, kind_id, title, place, starts_at, ends_at, guest_name, guest_email, note)
    select me, k.id, k.title, k.place, (day + make_interval(hours => g.hour)) at time zone 'UTC', (day + make_interval(hours => g.hour, mins => g.minutes)) at time zone 'UTC',
      case when ar then g.name_ar else g.name end, g.email, case when ar then g.note_ar else g.note end
    from halfpast.kinds k where k.id = case when g.is_call then call else plan end;
  end loop;
end $$;

revoke execute on all functions in schema halfpast from public;
grant execute on function halfpast.get_host, halfpast.get_times, halfpast.book, halfpast.get_booking, halfpast.cancel_booking to anon, authenticated;
grant execute on function halfpast.open_host, halfpast.save_hours, halfpast.fill_demo to authenticated;
grant execute on all functions in schema halfpast to service_role;
