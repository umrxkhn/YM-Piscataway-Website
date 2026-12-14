create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create index user_roles_user_id_idx on public.user_roles (user_id);
create policy "Users can read their own roles"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon, authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.wrapped_settings (
  id text primary key default 'piscataway-2026',
  chapter_name text not null default 'YM Piscataway',
  title text not null default 'Piscataway Wrapped 2026',
  subtitle text not null default 'Every Friday, every halaqah, every memory. One year of brotherhood, wrapped.',
  year integer not null default 2026 check (year between 2020 and 2100),
  published boolean not null default true,
  sample_data boolean not null default true,
  story_duration_ms integer not null default 7000 check (story_duration_ms between 3000 and 15000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.wrapped_settings to anon;
grant select, insert, update, delete on public.wrapped_settings to authenticated;
grant all on public.wrapped_settings to service_role;
alter table public.wrapped_settings enable row level security;
create policy "Published Wrapped settings are public"
on public.wrapped_settings for select to anon
using (published or sample_data);
create policy "Verified users and admins can read Wrapped settings"
on public.wrapped_settings for select to authenticated
using (published or sample_data or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can insert Wrapped settings"
on public.wrapped_settings for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update Wrapped settings"
on public.wrapped_settings for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete Wrapped settings"
on public.wrapped_settings for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create table public.wrapped_slides (
  id uuid primary key default gen_random_uuid(),
  eyebrow text not null default '',
  title text not null,
  description text not null default '',
  metric numeric,
  metric_prefix text not null default '',
  metric_suffix text not null default '',
  slide_type text not null default 'stat' check (slide_type in ('stat', 'text', 'photo', 'collage', 'closing')),
  accent text not null default 'gold' check (accent in ('gold', 'cyan', 'coral', 'lime', 'violet')),
  image_url text,
  image_key text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  is_sample boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.wrapped_slides to anon;
grant select, insert, update, delete on public.wrapped_slides to authenticated;
grant all on public.wrapped_slides to service_role;
alter table public.wrapped_slides enable row level security;
create index wrapped_slides_order_idx on public.wrapped_slides (sort_order);
create policy "Published Wrapped slides are public"
on public.wrapped_slides for select to anon
using (
  is_visible and (
    is_sample or exists (
      select 1 from public.wrapped_settings
      where id = 'piscataway-2026' and published
    )
  )
);
create policy "Verified users and admins can read Wrapped slides"
on public.wrapped_slides for select to authenticated
using (
  is_visible and (
    is_sample or exists (
      select 1 from public.wrapped_settings
      where id = 'piscataway-2026' and published
    ) or (select public.has_role((select auth.uid()), 'admin'))
  )
);
create policy "Admins can insert Wrapped slides"
on public.wrapped_slides for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update Wrapped slides"
on public.wrapped_slides for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete Wrapped slides"
on public.wrapped_slides for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create table public.wrapped_participants (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  display_name text not null,
  opted_into_matching boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.wrapped_participants to authenticated;
grant all on public.wrapped_participants to service_role;
alter table public.wrapped_participants enable row level security;
create index wrapped_participants_email_idx on public.wrapped_participants (email);
create policy "Participants can read their own record and admins can read all"
on public.wrapped_participants for select to authenticated
using (
  email = lower((select auth.jwt() ->> 'email'))
  or (select public.has_role((select auth.uid()), 'admin'))
);
create policy "Admins can insert participants"
on public.wrapped_participants for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Participants can update matching and admins can update all"
on public.wrapped_participants for update to authenticated
using (
  email = lower((select auth.jwt() ->> 'email'))
  or (select public.has_role((select auth.uid()), 'admin'))
)
with check (
  email = lower((select auth.jwt() ->> 'email'))
  or (select public.has_role((select auth.uid()), 'admin'))
);
create policy "Admins can delete participants"
on public.wrapped_participants for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create table public.wrapped_attendance (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.wrapped_participants(id) on delete cascade,
  event_name text not null,
  event_date date not null,
  hours numeric not null default 2 check (hours >= 0 and hours <= 24),
  activity text not null default 'Neighborhood Night',
  created_at timestamptz not null default now(),
  unique (participant_id, event_name, event_date, activity)
);
grant select, insert, update, delete on public.wrapped_attendance to authenticated;
grant all on public.wrapped_attendance to service_role;
alter table public.wrapped_attendance enable row level security;
create index wrapped_attendance_participant_date_idx on public.wrapped_attendance (participant_id, event_date);
create index wrapped_attendance_event_date_idx on public.wrapped_attendance (event_date);
create policy "Admins can read attendance"
on public.wrapped_attendance for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can insert attendance"
on public.wrapped_attendance for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update attendance"
on public.wrapped_attendance for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete attendance"
on public.wrapped_attendance for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create table public.wrapped_matches (
  id uuid primary key default gen_random_uuid(),
  participant_a_id uuid not null references public.wrapped_participants(id) on delete cascade,
  participant_b_id uuid not null references public.wrapped_participants(id) on delete cascade,
  score numeric not null check (score >= 0 and score <= 1),
  created_at timestamptz not null default now(),
  check (participant_a_id < participant_b_id),
  unique (participant_a_id, participant_b_id)
);
grant select, insert, update, delete on public.wrapped_matches to authenticated;
grant all on public.wrapped_matches to service_role;
alter table public.wrapped_matches enable row level security;
create index wrapped_matches_a_idx on public.wrapped_matches (participant_a_id);
create index wrapped_matches_b_idx on public.wrapped_matches (participant_b_id);
create policy "Admins can read matches"
on public.wrapped_matches for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can insert matches"
on public.wrapped_matches for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update matches"
on public.wrapped_matches for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete matches"
on public.wrapped_matches for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create table public.wrapped_personalities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  activity_keyword text not null default '',
  min_attendance integer not null default 0 check (min_attendance >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.wrapped_personalities to authenticated;
grant all on public.wrapped_personalities to service_role;
alter table public.wrapped_personalities enable row level security;
create policy "Admins can read personalities"
on public.wrapped_personalities for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can insert personalities"
on public.wrapped_personalities for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update personalities"
on public.wrapped_personalities for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete personalities"
on public.wrapped_personalities for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.wrapped_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke execute on function public.wrapped_set_updated_at() from public, anon, authenticated;

create trigger wrapped_settings_updated_at before update on public.wrapped_settings
for each row execute function public.wrapped_set_updated_at();
create trigger wrapped_slides_updated_at before update on public.wrapped_slides
for each row execute function public.wrapped_set_updated_at();
create trigger wrapped_participants_updated_at before update on public.wrapped_participants
for each row execute function public.wrapped_set_updated_at();

create or replace function public.get_personal_wrapped()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_email text := lower((select auth.jwt() ->> 'email'));
  v_participant public.wrapped_participants%rowtype;
  v_year integer := 2026;
  v_count integer := 0;
  v_hours numeric := 0;
  v_first_name text;
  v_first_date date;
  v_activity text;
  v_streak integer := 0;
  v_rank integer := 1;
  v_total_participants integer := 1;
  v_personality text;
  v_personality_description text;
  v_twin text;
  v_twin_score numeric;
  v_milestones jsonb := '[]'::jsonb;
begin
  if v_email is null or v_email = '' then
    raise exception 'Email verification is required';
  end if;

  select * into v_participant from public.wrapped_participants where email = v_email;
  if not found then
    return jsonb_build_object('found', false);
  end if;

  select year into v_year from public.wrapped_settings where id = 'piscataway-2026';
  v_year := coalesce(v_year, 2026);

  select count(*), coalesce(sum(hours), 0)
  into v_count, v_hours
  from public.wrapped_attendance
  where participant_id = v_participant.id and extract(year from event_date) = v_year;

  select event_name, event_date into v_first_name, v_first_date
  from public.wrapped_attendance
  where participant_id = v_participant.id and extract(year from event_date) = v_year
  order by event_date, event_name limit 1;

  select activity into v_activity
  from public.wrapped_attendance
  where participant_id = v_participant.id and extract(year from event_date) = v_year
  group by activity order by count(*) desc, activity limit 1;

  with weeks as (
    select distinct date_trunc('week', event_date)::date as week_start
    from public.wrapped_attendance
    where participant_id = v_participant.id and extract(year from event_date) = v_year
  ), grouped as (
    select week_start,
      week_start - (row_number() over (order by week_start)::integer * 7) as streak_group
    from weeks
  )
  select coalesce(max(count(*)), 0) into v_streak
  from grouped group by streak_group;

  with totals as (
    select participant_id, count(*) as attendance_count
    from public.wrapped_attendance
    where extract(year from event_date) = v_year
    group by participant_id
  ), ranked as (
    select participant_id, rank() over (order by attendance_count desc) as attendance_rank,
      count(*) over () as participant_count
    from totals
  )
  select attendance_rank, participant_count into v_rank, v_total_participants
  from ranked where participant_id = v_participant.id;

  v_rank := coalesce(v_rank, 1);
  v_total_participants := coalesce(v_total_participants, 1);

  select name, description into v_personality, v_personality_description
  from public.wrapped_personalities
  where is_active and (
    (activity_keyword <> '' and coalesce(v_activity, '') ilike '%' || activity_keyword || '%')
    or (activity_keyword = '' and min_attendance <= v_count)
  )
  order by case when activity_keyword <> '' then 0 else 1 end,
    min_attendance desc, sort_order
  limit 1;

  select other.display_name, m.score into v_twin, v_twin_score
  from public.wrapped_matches m
  join public.wrapped_participants other on other.id = case
    when m.participant_a_id = v_participant.id then m.participant_b_id
    else m.participant_a_id
  end
  join public.wrapped_participants self on self.id = v_participant.id
  where (m.participant_a_id = v_participant.id or m.participant_b_id = v_participant.id)
    and other.opted_into_matching and self.opted_into_matching
  order by m.score desc limit 1;

  select coalesce(jsonb_agg(label order by threshold), '[]'::jsonb) into v_milestones
  from (
    select threshold, label from (values
      (1, 'First Neighborhood Night'),
      (5, 'Five Fridays strong'),
      (10, 'Double-digit brotherhood'),
      (25, 'Twenty-five memories'),
      (50, 'Fifty moments of brotherhood')
    ) as milestones(threshold, label)
    where threshold <= v_count
  ) earned;

  return jsonb_build_object(
    'found', true,
    'display_name', v_participant.display_name,
    'opted_into_matching', v_participant.opted_into_matching,
    'year', v_year,
    'nn_attended', v_count,
    'total_hours', v_hours,
    'attendance_percentile', greatest(1, ceil((v_rank::numeric * 100) / v_total_participants)),
    'longest_streak', v_streak,
    'most_attended_activity', v_activity,
    'first_nn_name', v_first_name,
    'first_nn_date', v_first_date,
    'milestones', v_milestones,
    'personality', v_personality,
    'personality_description', v_personality_description,
    'brotherhood_twin', v_twin,
    'twin_score', v_twin_score
  );
end;
$$;
revoke execute on function public.get_personal_wrapped() from public, anon, authenticated;
grant execute on function public.get_personal_wrapped() to authenticated, service_role;

insert into public.wrapped_settings (id, published, sample_data)
values ('piscataway-2026', true, true);

insert into public.wrapped_personalities
  (name, description, activity_keyword, min_attendance, sort_order) values
  ('The Certified Oldhead', 'A steady presence who has seen the brotherhood grow', '', 40, 10),
  ('The Homebase Regular', 'The familiar face who makes every Friday feel like home', '', 15, 20),
  ('The Basketball Merchant', 'Always ready for one more game and one more win', 'basketball', 3, 30),
  ('The Wawa Warrior', 'Every good night somehow ends with a food run', 'food', 1, 40),
  ('The Halaqah Enthusiast', 'Present for the reminders, reflection, and growth', 'halaqah', 1, 50),
  ('The Friday Night Loyalist', 'Friday means brotherhood, week after week', 'neighborhood night', 10, 60),
  ('The Day One', 'Every meaningful journey starts with showing up', '', 1, 70);

insert into public.wrapped_slides
  (eyebrow, title, description, metric, metric_prefix, metric_suffix, slide_type, accent, image_key, sort_order) values
  ('YM Piscataway · 2026', 'A year built together', 'Every Friday became a story, and every story became brotherhood', null, '', '', 'text', 'gold', null, 10),
  ('Sample statistic', 'Neighborhood Nights hosted', 'Fridays spent praying, learning, eating, and growing together', 42, '', '', 'stat', 'gold', null, 20),
  ('Sample statistic', 'Hours of brotherhood', 'Time that turned familiar faces into lifelong friends', 126, '', '', 'stat', 'cyan', null, 30),
  ('Sample statistic', 'Brothers who attended', 'Different stories, one community, one unforgettable year', 85, '', '', 'stat', 'coral', null, 40),
  ('Sample statistic', 'Halaqahs delivered', 'Reminders that grounded us and brought us closer to our purpose', 36, '', '', 'stat', 'violet', null, 50),
  ('Sample highlight', 'The night everyone pulled up', 'Our most attended Neighborhood Night of the year', 68, '', ' brothers', 'stat', 'lime', null, 60),
  ('Sample highlight', 'The post-NN favorite', 'The food spot that kept the conversations going', null, '', '', 'text', 'coral', null, 70),
  ('Sample highlight', 'Wawa', 'Most visited food spot', null, '', '', 'text', 'gold', null, 80),
  ('Sample highlight', 'Basketball', 'Most played sport, followed by plenty of friendly debates about the score', null, '', '', 'text', 'cyan', null, 90),
  ('Sample statistic', 'Raised for the community', 'Generosity that helped keep the mission moving', 12500, '$', '', 'stat', 'lime', null, 100),
  ('Sample statistic', 'Community service impact', 'Volunteer hours dedicated to serving others', 240, '', '', 'stat', 'violet', null, 110),
  ('Sample memory', 'Big events. Bigger memories.', 'Conventions, retreats, and trips that brought us even closer', null, '', '', 'photo', 'gold', 'hero-photo-1', 120),
  ('Sample memory', 'The moments between the moments', 'The laughs, late nights, and snapshots we will carry forward', null, '', '', 'collage', 'coral', 'hero-photo-8', 130),
  ('Looking ahead', '2027, we are just getting started', 'More Fridays, more growth, more brotherhood, InshaAllah', null, '', '', 'closing', 'gold', null, 140);

create policy "Wrapped photos are publicly viewable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'wrapped-photos');
create policy "Admins can upload Wrapped photos"
on storage.objects for insert to authenticated
with check (bucket_id = 'wrapped-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update Wrapped photos"
on storage.objects for update to authenticated
using (bucket_id = 'wrapped-photos' and (select public.has_role((select auth.uid()), 'admin')))
with check (bucket_id = 'wrapped-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete Wrapped photos"
on storage.objects for delete to authenticated
using (bucket_id = 'wrapped-photos' and (select public.has_role((select auth.uid()), 'admin')));
