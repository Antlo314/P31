/* ============================================================
   P31 - v70: pause a team login, and approvals in the strategist's
   own dashboard. Run after v69. Safe to run more than once.

   HOW TO RUN (no pasting): from the project folder
     npx supabase db query --linked --project-ref xsnhxjttdizljaawpumz -f storefront_v70_team_pause_and_approvals.sql
   then deploy the function that changed:
     npx supabase functions deploy content-autopilot --no-verify-jwt
   The result is one row: pause_ready true, strategist_reads_batches true,
   version_recorded true.

   1. Pause (Melanie, Dec 7 2026: "lock my team members' access").
      Systems > Team & dashboards gets a Pause button on every login.
      Pausing moves the login's dashboards into paused_tools and empties
      tools, so every check on the site and in the functions (my_team_tools,
      has_team_tool, is_strategist) sees no dashboards at once. Resume puts
      them back. The account itself is kept; Remove still deletes the row.
   2. The social media strategist can see the autopilot batches, so her
      dashboard lists the ones waiting for approval. content-autopilot lets a
      signed-in strategist open and approve a batch without the email link.
   ============================================================ */

-- ----------------------------------------------------------
-- 1. Pause a login
-- ----------------------------------------------------------
ALTER TABLE public.team_access ADD COLUMN IF NOT EXISTS paused_tools TEXT[];
ALTER TABLE public.team_access ADD COLUMN IF NOT EXISTS paused_at TIMESTAMPTZ;
ALTER TABLE public.team_access ADD COLUMN IF NOT EXISTS paused_by TEXT;

-- ----------------------------------------------------------
-- 2. The strategist sees the autopilot batches
-- ----------------------------------------------------------
DROP POLICY IF EXISTS "Strategist reads batches" ON public.autopilot_batches;
CREATE POLICY "Strategist reads batches" ON public.autopilot_batches
  FOR SELECT TO authenticated USING (public.is_strategist());

-- ----------------------------------------------------------
-- 3. Record this script, then one row to prove it
-- ----------------------------------------------------------
DO $ver$
BEGIN
  IF to_regclass('public.schema_versions') IS NOT NULL THEN
    INSERT INTO public.schema_versions (version, name) VALUES (70, 'team pause and strategist approvals') ON CONFLICT (version) DO NOTHING;
  END IF;
END;
$ver$;

SELECT
  EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'team_access' AND column_name = 'paused_tools') AS pause_ready,
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'autopilot_batches' AND policyname = 'Strategist reads batches') AS strategist_reads_batches,
  CASE WHEN to_regclass('public.schema_versions') IS NULL THEN false
    ELSE query_to_xml('SELECT 1 FROM public.schema_versions WHERE version = 70', false, true, '')::text <> '' END AS version_recorded;
