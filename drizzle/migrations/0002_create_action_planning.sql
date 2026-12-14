CREATE TABLE public.ethan_action_plan_preferences (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  enabled boolean NOT NULL DEFAULT false,
  send_time text NOT NULL DEFAULT '06:30',
  timezone text NOT NULL DEFAULT 'Europe/Paris',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ethan_action_plan_send_time_check CHECK (send_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ethan_action_plan_preferences TO authenticated;
GRANT ALL ON public.ethan_action_plan_preferences TO service_role;
ALTER TABLE public.ethan_action_plan_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own action plan preferences" ON public.ethan_action_plan_preferences FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_ethan_action_plan_preferences_updated_at BEFORE UPDATE ON public.ethan_action_plan_preferences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.ethan_action_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  plan_on date NOT NULL,
  content text NOT NULL,
  daily_actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  generated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, plan_on)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ethan_action_plans TO authenticated;
GRANT ALL ON public.ethan_action_plans TO service_role;
ALTER TABLE public.ethan_action_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own action plans" ON public.ethan_action_plans FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX ethan_action_plans_user_date_idx ON public.ethan_action_plans(user_id, plan_on);