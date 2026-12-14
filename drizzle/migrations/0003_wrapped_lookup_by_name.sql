drop function if exists public.get_personal_wrapped();
drop function if exists public.set_wrapped_matching(boolean);

create or replace function public.get_personal_wrapped_by_name(_name text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_name text := lower(regexp_replace(btrim(coalesce(_name, '')), '\s+', ' ', 'g'));
  v_matches integer := 0;
  v_participant public.wrapped_participants%rowtype;
  v_year integer := 2026;
  v_published boolean := false;
  v_count integer := 0;
  v_hours numeric := 0;
  v_first_name text;
  v_first_date date;
  v_activity text;
  v_streak integer := 0;
  v_rank integer;
  v_total_participants integer;
  v_percentile integer := 100;
  v_personality text;
  v_personality_description text;
  v_twin text;
  v_twin_score numeric;
  v_milestones jsonb := '[]'::jsonb;
begin
  if length(v_name) < 2 or length(v_name) > 120 then
    return jsonb_build_object('found', false);
  end if;

  select year, published into v_year, v_published
  from public.wrapped_settings where id = 'piscataway-2026';
  v_year := coalesce(v_year, 2026);

  if not coalesce(v_published, false) then
    return jsonb_build_object('found', false);
  end if;

  select count(*) into v_matches from public.wrapped_participants
  where lower(regexp_replace(btrim(display_name), '\s+', ' ', 'g')) = v_name;
  if v_matches = 0 then
    return jsonb_build_object('found', false);
  elsif v_matches > 1 then
    return jsonb_build_object('found', false, 'ambiguous', true);
  end if;

  select * into v_participant from public.wrapped_participants
  where lower(regexp_replace(btrim(display_name), '\s+', ' ', 'g')) = v_name;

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
    select week_start - (row_number() over (order by week_start)::integer * 7) as streak_group
    from weeks
  ), runs as (
    select count(*) as run_length from grouped group by streak_group
  )
  select coalesce(max(run_length), 0) into v_streak from runs;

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

  if v_rank is not null and v_total_participants > 0 then
    v_percentile := least(100, greatest(1, ceil((v_rank::numeric * 100) / v_total_participants)::integer));
  end if;

  select name, description into v_personality, v_personality_description
  from public.wrapped_personalities
  where is_active and min_attendance <= v_count and (
    activity_keyword = ''
    or coalesce(v_activity, '') ilike '%' || activity_keyword || '%'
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
  where (m.participant_a_id = v_participant.id or m.participant_b_id = v_participant.id)
    and other.opted_into_matching and v_participant.opted_into_matching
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
    'attendance_percentile', v_percentile,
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
revoke execute on function public.get_personal_wrapped_by_name(text) from public;
grant execute on function public.get_personal_wrapped_by_name(text) to anon, authenticated, service_role;