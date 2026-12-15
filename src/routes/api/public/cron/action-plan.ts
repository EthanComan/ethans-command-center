import { createFileRoute } from "@tanstack/react-router";
import { actionPlanToMarkdown, isActionPlanDue, localClock } from "@/lib/action-plan";

async function run(request: Request): Promise<Response> {
  const provided = request.headers.get("x-ethan-cron-secret") ?? "";
  if (!provided) return new Response("Unauthorized", { status: 401 });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: ok } = await supabaseAdmin.rpc("ethan_verify_cron_token", { _token: provided });
  if (ok !== true) return new Response("Unauthorized", { status: 401 });

  const now = new Date();
  const { data: preferences, error } = await supabaseAdmin
    .from("ethan_action_plan_preferences")
    .select("user_id, send_time, timezone, email_to")
    .eq("enabled", true)
    .limit(100);
  if (error) return Response.json({ error: "Réglages indisponibles." }, { status: 503 });

  const due = (preferences ?? []).filter((preference) =>
    isActionPlanDue(now, preference.send_time, preference.timezone),
  );
  if (due.length === 0) return Response.json({ due: 0, scheduled: 0, emailed: 0, withoutChannel: 0 });

  const userIds = due.map((preference) => preference.user_id);
  const { data: subscriptions, error: subscriptionError } = await supabaseAdmin
    .from("ethan_push_subscriptions")
    .select("user_id")
    .in("user_id", userIds)
    .limit(500);
  if (subscriptionError) return Response.json({ error: "Appareils indisponibles." }, { status: 503 });
  const usersWithDevices = new Set((subscriptions ?? []).map((subscription) => subscription.user_id));

  const { generateAndStoreActionPlan } = await import("@/lib/action-plan.server");
  const { markdownToHtml, shouldSendActionPlanEmail } = await import("@/lib/email");
  const { sendEmail } = await import("@/lib/email.server");

  let scheduled = 0;
  let emailed = 0;
  let withoutChannel = 0;
  const failures: string[] = [];

  for (const preference of due.slice(0, 25)) {
    const hasDevice = usersWithDevices.has(preference.user_id);
    const hasEmail = shouldSendActionPlanEmail(preference);
    if (!hasDevice && !hasEmail) {
      withoutChannel += 1;
      continue;
    }

    try {
      const planOn = localClock(now, preference.timezone).date;
      const plan = await generateAndStoreActionPlan(supabaseAdmin, preference.user_id, planOn);

      if (hasDevice) {
        const firstActions = plan.today.slice(0, 3).map((task) => `${task.time} — ${task.title}`);
        const { error: pushError } = await supabaseAdmin.from("ethan_scheduled_push").upsert(
          {
            user_id: preference.user_id,
            key: `action-plan-${planOn}`,
            title: "ETHAN — Ton plan d’action du jour",
            body: firstActions.join("\n").slice(0, 400),
            url: "/planning",
            priority: "haute",
            send_at: now.toISOString(),
            sent_at: null,
          },
          { onConflict: "user_id,key", ignoreDuplicates: true },
        );
        if (pushError) throw new Error(pushError.message);
        scheduled += 1;
      }

      if (hasEmail) {
        const markdown = actionPlanToMarkdown(plan);
        const result = await sendEmail({
          to: preference.email_to?.trim() ?? "",
          subject: `ETHAN — Ton plan d’action du ${planOn}`,
          text: markdown,
          html: markdownToHtml(markdown),
        });
        if (result.ok) emailed += 1;
        else failures.push(`email:${preference.user_id}:${result.reason}`);
      }
    } catch {
      failures.push(preference.user_id);
    }
  }

  return Response.json({
    due: due.length,
    scheduled,
    emailed,
    withoutChannel,
    failed: failures.length,
    failures: failures.slice(0, 5),
  });
}

export const Route = createFileRoute("/api/public/cron/action-plan")({
  server: {
    handlers: {
      POST: async ({ request }) => run(request),
    },
  },
});
