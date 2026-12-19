import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_STRATEGY_LENGTH, STRATEGY_CATEGORY, validateStrategy } from "@/lib/director-strategy";

export const getDirectorStrategy = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("ethan_notes")
      .select("id,content,updated_at").eq("user_id", context.userId)
      .eq("category", STRATEGY_CATEGORY).order("updated_at", { ascending: false }).limit(1);
    if (error) throw new Error("Impossible de charger ton plan personnel.");
    return data?.[0] ?? null;
  });

export const saveDirectorStrategy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ content: z.string().trim().min(1).max(MAX_STRATEGY_LENGTH) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: existing, error: readError } = await context.supabase.from("ethan_notes")
      .select("id").eq("user_id", context.userId).eq("category", STRATEGY_CATEGORY)
      .order("updated_at", { ascending: false }).limit(1);
    if (readError) throw new Error("Impossible de vérifier ton plan enregistré.");
    const values = { content: validateStrategy(data.content), title: "Plan stratégique du Directeur", category: STRATEGY_CATEGORY, pinned: true };
    const id = existing?.[0]?.id;
    const query = id
      ? context.supabase.from("ethan_notes").update(values).eq("id", id).eq("user_id", context.userId)
      : context.supabase.from("ethan_notes").insert({ ...values, user_id: context.userId });
    const { error } = await query;
    if (error) throw new Error("Ton plan n’a pas été enregistré. Réessaie lorsque la connexion fonctionne.");
    return { ok: true };
  });