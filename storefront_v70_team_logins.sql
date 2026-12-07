/* ============================================================
   P31 - v70: team logins Melanie runs herself. Run after v69.
   Safe to run more than once.

   HOW TO RUN (no pasting): from the project folder
     npx supabase db query --linked --project-ref xsnhxjttdizljaawpumz -f storefront_v70_team_logins.sql
   then deploy the two functions that changed:
     npx supabase functions deploy content-autopilot --no-verify-jwt
     npx supabase functions deploy systems-admin
   The result is one row: pause_ready true, requests_ready true,
   request_rpc_ready true, end_sessions_ready true,
   strategist_reads_batches true, version_recorded true.

   1. Pause (Melanie, Dec 7 2026: "lock my team members' access").
      Systems > Team & dashboards has Pause on every login. Pausing moves
      the login's dashboards into paused_tools and empties tools, so every
      check (my_team_tools, has_team_tool, is_strategist) sees none at once.
      Resume puts them back. Remove still deletes the row.
   2. Approving team members. Someone who signs up at /portal with no
      dashboard can ask for team access (request_team_access); the request
      waits in Team & dashboards (and on Today) until an admin approves it
      with the dashboards she picks, or declines it.
   3. Shared role logins (like marketing@ for whoever holds the strategist
      role). The systems-admin function lets an admin set a team login's
      password, write who uses it now, and sign it out everywhere, so the
      login can be handed to the next person. team_end_sessions() is what
      it calls to end the old sessions; only the service role can run it.
   4. The social media strategist sees the autopilot batches, so her
      dashboard lists the ones waiting for approval, and content-autopilot
      lets her approve one while signed in (no email link needed).
   ============================================================ */

-- ----------------------------------------------------------
-- 1. Pause a login
-- ----------------------------------------------------------
ALTER TABLE public.team_access ADD COLUMN IF NOT EXISTS paused_tools TEXT[];
ALTER TABLE public.team_access ADD COLUMN IF NOT EXISTS paused_at TIMESTAMPTZ;
ALTER TABLE public.team_access ADD COLUMN IF NOT EXISTS paused_by TEXT;

-- ----------------------------------------------------------
-- 2. Requests for team access, approved by an admin
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.team_requests (
  email TEXT PRIMARY KEY,
  user_id UUID,
  full_name TEXT,
  role_title TEXT,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ,
  decided_by TEXT
);
ALTER TABLE public.team_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage team requests" ON public.team_requests;
CREATE POLICY "Admins manage team requests" ON public.team_requests FOR ALL TO authenticated
  USING (public.is_academy_admin()) WITH CHECK (public.is_academy_admin());
DROP POLICY IF EXISTS "See your own team request" ON public.team_requests;
CREATE POLICY "See your own team request" ON public.team_requests FOR SELECT TO authenticated
  USING (email = public.my_confirmed_email());
GRANT SELECT, UPDATE, DELETE ON public.team_requests TO authenticated;

-- Signed in with a confirmed email and no team login yet: ask for one.
-- Returns 'requested', 'pending' (already asked), or 'already' (already on the team).
CREATE OR REPLACE FUNCTION public.request_team_access(p_role TEXT, p_note TEXT DEFAULT NULL)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $fn$
DECLARE
  v_email TEXT := public.my_confirmed_email();
  v_name TEXT;
  v_role TEXT := left(trim(coalesce(p_role, '')), 80);
BEGIN
  IF v_email IS NULL THEN RAISE EXCEPTION 'Confirm your email first, then sign in and ask again.'; END IF;
  IF length(v_role) < 2 THEN RAISE EXCEPTION 'Tell us your role on the team.'; END IF;
  IF EXISTS (SELECT 1 FROM public.team_access t WHERE t.email = v_email) THEN RETURN 'already'; END IF;
  IF EXISTS (SELECT 1 FROM public.team_requests r WHERE r.email = v_email AND r.status = 'pending') THEN RETURN 'pending'; END IF;
  IF (SELECT count(*) FROM public.team_requests WHERE status = 'pending') >= 50 THEN
    RAISE EXCEPTION 'Too many requests are waiting right now. Please ask Melanie JC directly.';
  END IF;
  SELECT left(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), 120) INTO v_name FROM auth.users u WHERE u.id = auth.uid();
  INSERT INTO public.team_requests (email, user_id, full_name, role_title, note)
  VALUES (v_email, auth.uid(), v_name, v_role, left(nullif(trim(coalesce(p_note, '')), ''), 500))
  ON CONFLICT (email) DO UPDATE SET user_id = EXCLUDED.user_id, full_name = EXCLUDED.full_name, role_title = EXCLUDED.role_title,
    note = EXCLUDED.note, status = 'pending', created_at = now(), decided_at = NULL, decided_by = NULL;
  RETURN 'requested';
END;
$fn$;
REVOKE ALL ON FUNCTION public.request_team_access(TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_team_access(TEXT, TEXT) TO authenticated;

-- ----------------------------------------------------------
-- 3. Sign a login out everywhere (service role only: systems-admin)
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.team_end_sessions(p_user UUID)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth
AS $fn$
DECLARE n INTEGER;
BEGIN
  DELETE FROM auth.refresh_tokens WHERE user_id = p_user::text;
  DELETE FROM auth.sessions WHERE user_id = p_user;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$fn$;
REVOKE ALL ON FUNCTION public.team_end_sessions(UUID) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.team_end_sessions(UUID) TO service_role;

-- ----------------------------------------------------------
-- 4. The strategist sees the autopilot batches
-- ----------------------------------------------------------
DROP POLICY IF EXISTS "Strategist reads batches" ON public.autopilot_batches;
CREATE POLICY "Strategist reads batches" ON public.autopilot_batches
  FOR SELECT TO authenticated USING (public.is_strategist());

-- ----------------------------------------------------------
-- 5. Record this script, then one row to prove it
-- ----------------------------------------------------------
DO $ver$
BEGIN
  IF to_regclass('public.schema_versions') IS NOT NULL THEN
    INSERT INTO public.schema_versions (version, name) VALUES (70, 'team logins: pause, approvals, handover') ON CONFLICT (version) DO NOTHING;
  END IF;
END;
$ver$;

SELECT
  EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'team_access' AND column_name = 'paused_tools') AS pause_ready,
  to_regclass('public.team_requests') IS NOT NULL AS requests_ready,
  to_regprocedure('public.request_team_access(text,text)') IS NOT NULL AS request_rpc_ready,
  to_regprocedure('public.team_end_sessions(uuid)') IS NOT NULL AS end_sessions_ready,
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'autopilot_batches' AND policyname = 'Strategist reads batches') AS strategist_reads_batches,
  CASE WHEN to_regclass('public.schema_versions') IS NULL THEN false
    ELSE query_to_xml('SELECT 1 FROM public.schema_versions WHERE version = 70', false, true, '')::text <> '' END AS version_recorded;
