import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getDirectorStrategy, saveDirectorStrategy } from "@/lib/director-strategy.functions";
import { MAX_STRATEGY_LENGTH, validateStrategy } from "@/lib/director-strategy";

export function DirectorStrategy() {
  const read = useServerFn(getDirectorStrategy);
  const write = useServerFn(saveDirectorStrategy);
  const qc = useQueryClient();
  const plan = useQuery({ queryKey: ["ethan", "strategy"], queryFn: () => read(), retry: false });
  const [content, setContent] = useState("");
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (!dirty && plan.data) setContent(plan.data.content); }, [plan.data, dirty]);
  const save = useMutation({
    mutationFn: () => write({ data: { content: validateStrategy(content) } }),
    onSuccess: () => {
      setDirty(false);
      void qc.invalidateQueries({ queryKey: ["ethan", "strategy"] });
      void qc.invalidateQueries({ queryKey: ["rows", "ethan_notes"] });
      toast.success("Plan enregistré : ETHAN le lira à ton prochain message.");
    },
    onError: (error) => toast.error(error.message),
  });
  return <details className="border-b border-border px-6 py-3">
    <summary className="cursor-pointer text-sm font-medium">Mon plan stratégique · {plan.data ? "enregistré" : "à ajouter"}</summary>
    <div className="mx-auto mt-3 max-h-[45svh] max-w-3xl space-y-3 overflow-y-auto">
      <p className="text-xs text-muted-foreground">Ajoute ton plan complet ici. Il reste dans tes notes privées et nourrit le Directeur, jamais le Builder. Un document daté n’est pas une preuve de signature ni d’encaissement.</p>
      {plan.isError && <p role="alert" className="text-sm text-destructive">Ton plan ne peut pas être chargé. Vérifie la connexion avant de l’enregistrer.</p>}
      <label className="block text-sm">Importer un plan texte (.md ou .txt)
        <input className="mt-1 block w-full text-sm" type="file" accept=".md,.txt,text/plain,text/markdown" onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          try {
            if (file.size > MAX_STRATEGY_LENGTH * 4) throw new Error("Ce fichier est trop volumineux.");
            const text = validateStrategy(await file.text());
            setContent(text); setDirty(true);
          } catch (error) { toast.error(error instanceof Error ? error.message : "Impossible de lire le fichier."); }
          event.target.value = "";
        }} />
      </label>
      <label className="block text-sm">Plan personnel du Directeur
        <textarea className="mt-1 min-h-40 w-full rounded-md border border-input bg-background p-3 text-sm" maxLength={MAX_STRATEGY_LENGTH} value={content} onChange={(event) => { setContent(event.target.value); setDirty(true); }} />
      </label>
      <p className="text-xs text-muted-foreground">{content.length} / {MAX_STRATEGY_LENGTH} caractères · L’import ne l’enregistre pas automatiquement.</p>
      <Button size="sm" disabled={!content.trim() || save.isPending || !plan.isSuccess} onClick={() => save.mutate()}>{save.isPending ? "Enregistrement…" : "Enregistrer mon plan pour ETHAN"}</Button>
    </div>
  </details>;
}