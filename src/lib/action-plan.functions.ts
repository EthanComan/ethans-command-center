import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const sendTime = z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/);

export const generateActionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ planOn: localDate }).parse(input))
  .handler(async ({ data, context }) => {
    const { generateAndStoreActionPlan } = await import("@/lib/action-plan.server");
    return generateAndStoreActionPlan(context.supabase, context.userId, data.planOn);
  });

export const getActionPlanAutomation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("ethan_action_plan_preferences")
      .select("enabled, send_time, timezone")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Impossible de lire l’automatisation du plan.");
    return data ?? { enabled: false, send_time: "06:30", timezone: "Europe/Paris" };
  });

export const setActionPlanAutomation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ enabled: z.boolean(), sendTime, timezone: z.string().min(1).max(64) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("ethan_action_plan_preferences").upsert(
      {
        user_id: context.userId,
        enabled: data.enabled,
        send_time: data.sendTime,
        timezone: data.timezone,
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error("Impossible d’enregistrer l’automatisation du plan.");
    return { enabled: data.enabled, send_time: data.sendTime, timezone: data.timezone };
  });
