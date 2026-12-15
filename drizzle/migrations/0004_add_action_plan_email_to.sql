ALTER TABLE public.ethan_action_plan_preferences
  ADD COLUMN IF NOT EXISTS email_to text;

COMMENT ON COLUMN public.ethan_action_plan_preferences.email_to IS 'Adresse email qui recoit la copie complete du plan d action quotidien.';