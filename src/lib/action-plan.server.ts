import type { SupabaseClient } from "@supabase/supabase-js";
import {
  actionPlanToMarkdown,
  buildActionPlan,
  type ActionPlan,
  type GoalInput,
  type HabitInput,
  type TaskInput,
} from "@/lib/action-plan";

export async function generateAndStoreActionPlan(
  client: SupabaseClient,
  userId: string,
  planOn: string,
): Promise<ActionPlan> {
  const [goalsResult, tasksResult, habitsResult] = await Promise.all([
    client
      .from("ethan_goals")
      .select("id, title, description, horizon, target_date, target_value, current_value, unit, status")
      .eq("user_id", userId)
      .order("target_date", { ascending: true })
      .limit(100),
    client
      .from("ethan_tasks")
      .select("id, title, detail, due_on, priority, status")
      .eq("user_id", userId)
      .order("due_on", { ascending: true })
      .limit(100),
    client
      .from("ethan_habits")
      .select("id, title, detail, time_of_day, active")
      .eq("user_id", userId)
      .eq("active", true)
      .order("time_of_day", { ascending: true })
      .limit(100),
  ]);
  const failure = goalsResult.error ?? tasksResult.error ?? habitsResult.error;
  if (failure) throw new Error("Impossible de lire les données réelles du plan.");

  const plan = buildActionPlan(
    {
      goals: (goalsResult.data ?? []) as GoalInput[],
      tasks: (tasksResult.data ?? []) as TaskInput[],
      habits: (habitsResult.data ?? []) as HabitInput[],
    },
    new Date(`${planOn}T12:00:00.000Z`),
  );
  const { error } = await client.from("ethan_action_plans").upsert(
    {
      user_id: userId,
      plan_on: planOn,
      content: actionPlanToMarkdown(plan),
      daily_actions: plan.today,
      generated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,plan_on" },
  );
  if (error) throw new Error("Impossible d’enregistrer le plan d’action.");
  return plan;
}
