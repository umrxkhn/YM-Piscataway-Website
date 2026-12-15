CREATE TABLE public.wrapped_member_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text NOT NULL UNIQUE,
  roster_name text NOT NULL,
  display_name text NOT NULL,
  year integer NOT NULL DEFAULT 2026,
  attendance_count integer NOT NULL CHECK (attendance_count >= 0),
  nights_tracked integer NOT NULL DEFAULT 45 CHECK (nights_tracked > 0),
  attendance_percentage numeric NOT NULL,
  attendance_rank integer NOT NULL,
  top_percent numeric NOT NULL,
  personality text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wrapped_member_summaries_lookup_idx
  ON public.wrapped_member_summaries (lower(regexp_replace(btrim(display_name), '\s+', ' ', 'g')));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wrapped_member_summaries TO authenticated;
GRANT ALL ON public.wrapped_member_summaries TO service_role;
ALTER TABLE public.wrapped_member_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read member summaries" ON public.wrapped_member_summaries
  FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can insert member summaries" ON public.wrapped_member_summaries
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can update member summaries" ON public.wrapped_member_summaries
  FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete member summaries" ON public.wrapped_member_summaries
  FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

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
  v_personality_description text;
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

  select count(*) into v_matches from public.wrapped_member_summaries
  where year = v_year and lower(regexp_replace(btrim(display_name), '\s+', ' ', 'g')) = v_name;
  if v_matches = 0 then
    return jsonb_build_object('found', false);
  elsif v_matches > 1 then
    return jsonb_build_object('found', false, 'ambiguous', true);
  end if;

  select * into v_member from public.wrapped_member_summaries
  where year = v_year and lower(regexp_replace(btrim(display_name), '\s+', ' ', 'g')) = v_name;

  select count(*) into v_roster from public.wrapped_member_summaries where year = v_year;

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
    'roster_size', v_roster,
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