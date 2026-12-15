ALTER TABLE public.wrapped_slides ADD COLUMN IF NOT EXISTS chart jsonb;

CREATE OR REPLACE FUNCTION public.get_personal_wrapped_by_name(_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_name text := lower(regexp_replace(btrim(coalesce(_name, '')), '\s+', ' ', 'g'));
  v_matches integer := 0;
  v_member public.wrapped_member_summaries%rowtype;
  v_year integer := 2026;
  v_published boolean := false;
  v_roster integer := 0;
  v_roster_average numeric;
  v_live_rank integer;
  v_personality_description text;
  v_milestones jsonb := '[]'::jsonb;
begin
  if length(v_name) < 1 or length(v_name) > 120 then
    return jsonb_build_object('found', false);
  end if;

  select year, published into v_year, v_published
  from public.wrapped_settings where id = 'piscataway-2026';
  v_year := coalesce(v_year, 2026);

  if not coalesce(v_published, false) then
    return jsonb_build_object('found', false);
  end if;

  select count(*) into v_matches from public.wrapped_member_summaries
  where year = v_year and (
    lower(regexp_replace(btrim(display_name), '\s+', ' ', 'g')) = v_name
    or v_name = any(aliases)
  );
  if v_matches = 0 then
    return jsonb_build_object('found', false);
  elsif v_matches > 1 then
    return jsonb_build_object('found', false, 'ambiguous', true);
  end if;

  select * into v_member from public.wrapped_member_summaries
  where year = v_year and (
    lower(regexp_replace(btrim(display_name), '\s+', ' ', 'g')) = v_name
    or v_name = any(aliases)
  );

  select count(*), round(avg(attendance_count), 1) into v_roster, v_roster_average
  from public.wrapped_member_summaries where year = v_year;

  select count(*) + 1 into v_live_rank
  from public.wrapped_member_summaries
  where year = v_year and attendance_count > v_member.attendance_count;

  select description into v_personality_description
  from public.wrapped_personalities
  where is_active and name = v_member.personality
  limit 1;

  select coalesce(jsonb_agg(label order by threshold), '[]'::jsonb) into v_milestones
  from (
    select threshold, label from (values
      (1, 'First Neighborhood Night'),
      (5, 'Five Fridays strong'),
      (10, 'Double-digit brotherhood'),
      (25, 'Twenty-five memories'),
      (50, 'Fifty moments of brotherhood')
    ) as milestones(threshold, label)
    where threshold <= v_member.attendance_count
  ) earned;

  return jsonb_build_object(
    'found', true,
    'display_name', v_member.display_name,
    'opted_into_matching', false,
    'year', v_year,
    'nn_attended', v_member.attendance_count,
    'nights_tracked', v_member.nights_tracked,
    'attendance_percentage', v_member.attendance_percentage,
    'attendance_rank', v_member.attendance_rank,
    'live_rank', v_live_rank,
    'roster_size', v_roster,
    'roster_average', v_roster_average,
    'attendance_percentile', v_member.top_percent,
    'total_hours', null,
    'longest_streak', null,
    'most_attended_activity', null,
    'first_nn_name', null,
    'first_nn_date', null,
    'milestones', v_milestones,
    'personality', v_member.personality,
    'personality_description', v_personality_description,
    'brotherhood_twin', null,
    'twin_score', null
  );
end;
$function$;