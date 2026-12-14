DROP POLICY "Users manage their own action plan preferences" ON public.ethan_action_plan_preferences;
CREATE POLICY "Users manage their own action plan preferences" ON public.ethan_action_plan_preferences FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY "Users manage their own action plans" ON public.ethan_action_plans;
CREATE POLICY "Users manage their own action plans" ON public.ethan_action_plans FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.ethan_trigger_action_plan_worker()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  _token text;
BEGIN
  SELECT value INTO _token FROM public.ethan_private_config WHERE key = 'cron_token';
  IF _token IS NULL OR length(_token) < 32 THEN
    RAISE EXCEPTION 'Jeton du programmateur indisponible';
  END IF;
  PERFORM net.http_post(
    url := 'https://project--4b4aa5aa-d6c2-42c2-ada4-53262c866d5b.lovable.app/api/public/cron/action-plan',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-ethan-cron-secret', _token),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
END;
$$;
REVOKE ALL ON FUNCTION public.ethan_trigger_action_plan_worker() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ethan_trigger_action_plan_worker() TO service_role;

SELECT cron.unschedule('ethan-action-plan-worker') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ethan-action-plan-worker');
SELECT cron.schedule('ethan-action-plan-worker', '30 3,4,5,6 * * *', $$SELECT public.ethan_trigger_action_plan_worker();$$);