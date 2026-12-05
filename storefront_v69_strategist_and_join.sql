/* ============================================================
   P31 - v69: the revised Collective application, the social media
   strategist login, and daily posting for the Collective Instagram and
   the Marketplace TikTok. Run after v65. Safe to run more than once.

   HOW TO RUN (no pasting): from the project folder
     npx supabase db query --linked --project-ref xsnhxjttdizljaawpumz -f storefront_v69_strategist_and_join.sql
   then deploy the three functions that changed:
     npx supabase functions deploy studio-zernio
     npx supabase functions deploy content-autopilot --no-verify-jwt
     npx supabase functions deploy join-notify
   The result is one row: interests_updated true, strategist_tool true,
   is_strategist_ready true, collective_daily true, nova_approves true,
   version_recorded true.

   1. submit_collective_application(): the choices of Melanie's revised
      Google Form ("Business Coaching", "Couples Private Mentorship"),
      and "What inspires you to join" is now required.
   2. A new team dashboard, 'strategist' (Social media strategist). Its
      login can upload approved content, schedule Instagram and TikTok
      posts, see how both perform, and email an AI-drafted batch to
      marketing@p31market.com for Nova to approve. It has no Studio seat:
      no messages, comments, Facebook, Systems or admin pages.
      is_strategist() is what the studio-zernio and content-autopilot
      functions check. Give someone the login in Systems > Team &
      dashboards (dashboard: Social media strategist).
   3. Posting schedule: the Collective Instagram gets 1 autopilot post a
      day, the Marketplace posts also go to the Market TikTok, the
      autopilot is switched on, and marketing@p31market.com is added to
      the approvers. Everything else in the schedule is kept as it is.
      Nothing posts until a batch is approved, same as before.
   ============================================================ */

-- ----------------------------------------------------------
-- 1. The revised Collective application
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_collective_application(p JSONB)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $fn$
DECLARE
  v_email TEXT := lower(trim(coalesce(p->>'email', '')));
  v_name TEXT := trim(coalesce(p->>'full_name', ''));
  v_phone TEXT := trim(coalesce(p->>'phone', ''));
  v_heard TEXT := trim(coalesce(p->>'heard_from', ''));
  v_growth TEXT[];
  v_interests TEXT[];
  v_id UUID;
  c_heard CONSTANT TEXT[] := ARRAY['P31 Vendor', 'P31 Panelist', 'P31 Collective Member', 'Social Media'];
  c_growth CONSTANT TEXT[] := ARRAY['Business Development', 'Marketing', 'Networking', 'Leadership', 'Accountability',
    'Faith/Obedience', 'Personal Growth/Purpose', 'Healthy Lifestyle', 'Public Speaking'];
  -- The revised Google Form (Dec 2026); the two older coaching choices stay accepted for old pages still open.
  c_interests CONSTANT TEXT[] := ARRAY['Private Faith-Based Mentorship', 'Business Coaching', 'Couples Private Mentorship',
    'P31 Marketplace virtual storefront', 'Not right now', 'Healthy Lifestyle Coaching', 'Marketing Strategy Coaching'];
  v_desc TEXT := trim(coalesce(p->>'business_description', ''));
BEGIN
  IF coalesce(p->>'trap', '') <> '' THEN RETURN true; END IF;              -- bot: pretend it worked

  SELECT coalesce(array_agg(DISTINCT x), '{}') INTO v_growth FROM jsonb_array_elements_text(coalesce(p->'growth_areas', '[]')) x WHERE x = ANY (c_growth);
  SELECT coalesce(array_agg(DISTINCT x), '{}') INTO v_interests FROM jsonb_array_elements_text(coalesce(p->'interests', '[]')) x WHERE x = ANY (c_interests);

  IF length(v_name) < 2 THEN RAISE EXCEPTION 'Please add your first and last name.'; END IF;
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Please add a valid email address.'; END IF;
  IF length(regexp_replace(v_phone, '\D', '', 'g')) < 7 THEN RAISE EXCEPTION 'Please add a phone number we can reach you at.'; END IF;
  IF length(trim(coalesce(p->>'city_state', ''))) < 2 THEN RAISE EXCEPTION 'Please add your city and state.'; END IF;
  IF length(trim(coalesce(p->>'birthday', ''))) < 3 THEN RAISE EXCEPTION 'Please add your birthday (month and day).'; END IF;
  IF NOT (v_heard = ANY (c_heard) OR (v_heard LIKE 'Other:%' AND length(v_heard) > 7)) THEN
    RAISE EXCEPTION 'Please tell us how you found our community.';
  END IF;
  -- The join page also writes the new choices into the description in case this script hadn't run yet; drop that line.
  v_desc := trim(regexp_replace(v_desc, '\s*Interested in: [^\n]*$', ''));
  IF length(trim(coalesce(p->>'inspiration', ''))) < 2 THEN RAISE EXCEPTION 'Please tell us what inspires you to join The P31 Collective.'; END IF;
  IF cardinality(v_growth) NOT BETWEEN 1 AND 4 THEN RAISE EXCEPTION 'Choose up to 4 areas you hope to grow in.'; END IF;
  IF cardinality(v_interests) < 1 THEN RAISE EXCEPTION 'Choose what you would be interested in (or “Not right now”).'; END IF;
  IF coalesce((p->>'agreed')::boolean, false) IS NOT TRUE THEN RAISE EXCEPTION 'Please agree to the membership terms to apply.'; END IF;

  IF EXISTS (SELECT 1 FROM collective_applications WHERE lower(email) = v_email AND created_at > now() - interval '10 minutes') THEN
    RETURN true;                                                            -- double submit
  END IF;
  IF (SELECT count(*) FROM collective_applications WHERE created_at > now() - interval '1 hour') > 60 THEN
    RAISE EXCEPTION 'We''re getting a lot of applications right now. Please try again shortly.';
  END IF;

  INSERT INTO collective_applications (full_name, business_name, email, phone, city_state, birthday, socials, heard_from,
    business_description, inspiration, growth_areas, interests, agreed, user_id, source)
  VALUES (left(v_name, 120), left(nullif(trim(coalesce(p->>'business_name', '')), ''), 160), v_email, left(v_phone, 40),
    left(trim(p->>'city_state'), 120), left(trim(p->>'birthday'), 20), left(nullif(trim(coalesce(p->>'socials', '')), ''), 300),
    left(v_heard, 160), left(nullif(v_desc, ''), 2000),
    left(nullif(trim(coalesce(p->>'inspiration', '')), ''), 2000), v_growth, v_interests, true, auth.uid(),
    left(nullif(trim(coalesce(p->>'source', '')), ''), 60))
  RETURNING id INTO v_id;

  PERFORM public.crm_add(v_email, v_name, v_phone, auth.uid(), 'collective_application', 'Applied to join P31 Collective',
    jsonb_build_object('business', p->>'business_name', 'city', p->>'city_state', 'heard_from', v_heard,
      'growth', v_growth, 'interests', v_interests), 'join form', 'prospect', v_id::text);
  RETURN true;
END;
$fn$;
REVOKE ALL ON FUNCTION public.submit_collective_application(JSONB) FROM public;
GRANT EXECUTE ON FUNCTION public.submit_collective_application(JSONB) TO anon, authenticated;

-- ----------------------------------------------------------
-- 2. The social media strategist dashboard
-- ----------------------------------------------------------
DO $k$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT conname FROM pg_constraint WHERE conrelid = 'public.team_access'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%tools%' LOOP
    EXECUTE format('ALTER TABLE public.team_access DROP CONSTRAINT %I', r.conname);
  END LOOP;
END;
$k$;
ALTER TABLE public.team_access ADD CONSTRAINT team_access_tools_check
  CHECK (tools <@ ARRAY['studio', 'social', 'emails', 'classroom', 'people', 'vendors', 'events', 'orders', 'shops', 'davinci', 'strategist']::TEXT[]);

-- Signed in with a confirmed email that has the strategist dashboard. (Admins and Studio seats
-- already have more than this, so they are checked with is_studio_member() first.)
CREATE OR REPLACE FUNCTION public.is_strategist()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth
AS $fn$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.team_access t WHERE t.email = public.my_confirmed_email() AND 'strategist' = ANY (t.tools));
$fn$;
REVOKE ALL ON FUNCTION public.is_strategist() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_strategist() TO authenticated;

-- ----------------------------------------------------------
-- 3. Daily posting: Collective Instagram 1 a day, Market TikTok on, Nova approves
-- ----------------------------------------------------------
UPDATE public.autopilot_settings s
SET enabled = true,
    approvers = (SELECT array_agg(DISTINCT a) FROM unnest(coalesce(s.approvers, '{}'::TEXT[]) || ARRAY['marketing@p31market.com']::TEXT[]) a),
    schedule = jsonb_build_object(
      'market',
        coalesce(s.schedule -> 'market',
                 jsonb_build_object('enabled', true, 'posts_per_day', s.posts_per_day, 'days', '[0,1,2,3,4,5,6]'::jsonb, 'times', 'best',
                                    'platforms', '{"instagram": true, "facebook": true}'::jsonb))
        || jsonb_build_object('platforms', coalesce(s.schedule #> '{market,platforms}', '{"instagram": true, "facebook": true}'::jsonb) || '{"tiktok": true}'::jsonb),
      'collective',
        coalesce(s.schedule -> 'collective', '{"days": [0,1,2,3,4,5,6], "times": "best"}'::jsonb)
        || jsonb_build_object('enabled', true, 'platforms', '{"instagram": true}'::jsonb,
             'posts_per_day', greatest(1, coalesce((s.schedule #>> '{collective,posts_per_day}')::INT, 1)))
    )
WHERE s.id = 1;

-- ----------------------------------------------------------
-- 4. Record this script, then one row to prove it
-- ----------------------------------------------------------
DO $ver$
BEGIN
  IF to_regclass('public.schema_versions') IS NOT NULL THEN
    INSERT INTO public.schema_versions (version, name) VALUES (69, 'strategist and revised join form') ON CONFLICT (version) DO NOTHING;
  END IF;
END;
$ver$;

SELECT
  position('Couples Private Mentorship' IN pg_get_functiondef('public.submit_collective_application(jsonb)'::regprocedure)) > 0 AS interests_updated,
  EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'public.team_access'::regclass AND conname = 'team_access_tools_check'
    AND pg_get_constraintdef(oid) LIKE '%strategist%') AS strategist_tool,
  to_regprocedure('public.is_strategist()') IS NOT NULL AS is_strategist_ready,
  (SELECT (schedule #>> '{collective,enabled}')::BOOLEAN AND (schedule #>> '{collective,posts_per_day}')::INT >= 1
     AND (schedule #>> '{market,platforms,tiktok}')::BOOLEAN FROM public.autopilot_settings WHERE id = 1) AS collective_daily,
  (SELECT 'marketing@p31market.com' = ANY (approvers) FROM public.autopilot_settings WHERE id = 1) AS nova_approves,
  CASE WHEN to_regclass('public.schema_versions') IS NULL THEN false
    ELSE query_to_xml('SELECT 1 FROM public.schema_versions WHERE version = 69', false, true, '')::text <> '' END AS version_recorded;
