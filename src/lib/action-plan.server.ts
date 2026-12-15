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

export interface EmailDelivery {
  ok: boolean;
  reason: string;
}

/**
 * Envoie la copie complète du plan d'action.
 * - Avec une clé Resend (RESEND_API_KEY) : envoi indépendant via Resend, à l'adresse fournie.
 * - Sans clé : notification Lovable au propriétaire du projet, à l'adresse de son compte.
 */
export async function sendActionPlanEmail(input: {
  markdown: string;
  planOn: string;
  to: string | null;
}): Promise<EmailDelivery> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    if (!input.to) return { ok: false, reason: "destinataire_absent" };
    const { sendEmail } = await import("@/lib/email.server");
    const { markdownToHtml } = await import("@/lib/email");
    return sendEmail({
      to: input.to,
      subject: `ETHAN — Ton plan d’action du ${input.planOn}`,
      text: input.markdown,
      html: markdownToHtml(input.markdown),
    });
  }

  const { notifyOwner } = await import("@lovable.dev/email-js");
  const result = await notifyOwner(
    { subject: `ETHAN — Ton plan d’action du ${input.planOn}`, text: input.markdown },
    { apiKey: process.env.LOVABLE_API_KEY, idempotencyKey: `action-plan-${input.planOn}` },
  );
  console.log("owner notification", JSON.stringify(result));
  return result.sent ? { ok: true, reason: "envoye" } : { ok: false, reason: result.reason };
}
