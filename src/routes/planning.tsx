import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, CalendarDays, CheckCircle2, Download, FileText, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuthed } from "@/hooks/use-ethan-data";
import {
  generateActionPlan,
  getActionPlanAutomation,
  setActionPlanAutomation,
} from "@/lib/action-plan.functions";
import {
  actionPlanToCalendar,
  actionPlanToMarkdown,
  type ActionPlan,
} from "@/lib/action-plan";
import { enableRemotePush } from "@/modules/notifications/push";

export const Route = createFileRoute("/planning")({
  head: () => ({
    meta: [
      { title: "Plan d’action quotidien — ETHAN" },
      { name: "description", content: "Un plan d’action court, moyen et long terme, transformé en tâches quotidiennes téléchargeables et envoyées automatiquement." },
      { property: "og:title", content: "Plan d’action quotidien — ETHAN" },
      { property: "og:description", content: "Tes objectifs de vie et ta mission traduits en actions à faire, sans dossiers ni données inventées." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlanningPage,
});

function todayLocal(): string {
  const parts = new Intl.DateTimeFormat("fr-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${read("year")}-${read("month")}-${read("day")}`;
}

async function saveFile(content: string, type: string, filename: string) {
  const file = new File([content], filename, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function PlanningPage() {
  const authed = useAuthed();
  const generate = useServerFn(generateActionPlan);
  const readAutomation = useServerFn(getActionPlanAutomation);
  const saveAutomation = useServerFn(setActionPlanAutomation);
  const [plan, setPlan] = useState<ActionPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [sendTime, setSendTime] = useState("06:30");
  const [emailTo, setEmailTo] = useState("");
  const [message, setMessage] = useState("");
  const lastSavedEmail = useRef("");

  useEffect(() => {
    if (authed !== true) return;
    void readAutomation()
      .then((settings) => {
        setEnabled(settings.enabled);
        setSendTime(settings.send_time);
        const saved = settings.email_to ?? "";
        setEmailTo(saved);
        lastSavedEmail.current = saved;
      })
      .catch(() => setMessage("Impossible de lire les réglages automatiques."));
  }, [authed, readAutomation]);

  const build = async () => {
    setBusy(true);
    setMessage("");
    try {
      const result = await generate({ data: { planOn: todayLocal() } });
      setPlan(result);
    } catch {
      setMessage("Impossible de construire le plan. Vérifie ta connexion puis réessaie.");
    } finally {
      setBusy(false);
    }
  };

  const saveEmail = async () => {
    const next = emailTo.trim();
    if (next.toLowerCase() === lastSavedEmail.current.toLowerCase()) return;
    setBusy(true);
    setMessage("");
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
      await saveAutomation({ data: { enabled, sendTime, timezone, emailTo: next } });
      lastSavedEmail.current = next;
      setEmailTo(next);
      setMessage(next ? `Adresse enregistrée : ${next}.` : "Adresse email retirée.");
    } catch {
      setMessage("Impossible d’enregistrer l’adresse email.");
    } finally {
      setBusy(false);
    }
  };

  const changeAutomation = async (nextEnabled: boolean) => {
    setBusy(true);
    setMessage("");
    try {
      if (nextEnabled) {
        const remote = await enableRemotePush();
        if (!remote.ok) {
          setMessage("Autorise d’abord les notifications sur cet appareil depuis la page Notifications.");
          return;
        }
      }
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
      await saveAutomation({ data: { enabled: nextEnabled, sendTime, timezone, emailTo } });
      setEnabled(nextEnabled);
      setMessage(nextEnabled
        ? `Plan automatique activé à ${sendTime}. La réception dépend de l’appareil autorisé et du service de notifications.`
        : "Envoi automatique désactivé.");
    } catch {
      setMessage("Impossible de modifier l’envoi automatique.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-gold">
            <CalendarDays className="h-3.5 w-3.5" /> Plan d’action
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Ta mission, traduite en actions.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Court, moyen et long terme. Ici, uniquement les tâches à faire : aucun dossier commercial, aucun rendez-vous inventé.
          </p>
        </div>
        <button
          onClick={build}
          disabled={busy || authed !== true}
          className="inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          {plan ? "Actualiser mon plan" : "Construire mon plan"}
        </button>
      </header>

      {authed === false && (
        <p className="mt-6 rounded-xl border border-border bg-elevated p-4 text-sm text-muted-foreground">
          Connecte-toi pour utiliser tes vraies données. <Link to="/auth" className="text-gold">Se connecter</Link>
        </p>
      )}

      <section className="mt-8 rounded-2xl border border-border bg-elevated p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold"><BellRing className="h-4 w-4 text-gold" /> Recevoir le plan sans ouvrir ETHAN</h2>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
              Une notification quotidienne reprend les premières actions. Elle nécessite un appareil autorisé et une connexion au service de notifications ; aucune réception ne peut être garantie en permanence.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Heure d’envoi du plan"
              value={sendTime}
              disabled={busy || enabled}
              onChange={(event) => setSendTime(event.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="06:30">06 h 30</option>
              <option value="07:30">07 h 30</option>
              <option value="08:30">08 h 30</option>
            </select>
            <button
              onClick={() => changeAutomation(!enabled)}
              disabled={busy || authed !== true}
              className="rounded-md border border-border px-4 py-2 text-xs text-muted-foreground transition-colors hover:border-gold/40 hover:text-gold disabled:opacity-40"
            >
              {enabled ? "Désactiver" : "Activer"}
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">État : {enabled ? `automatique à ${sendTime}` : "manuel"} · Génération sans appel IA.</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label htmlFor="plan-email" className="text-xs text-muted-foreground">
            Copie complète par email
          </label>
          <input
            id="plan-email"
            type="email"
            value={emailTo}
            disabled={busy || authed !== true}
            onChange={(event) => setEmailTo(event.target.value)}
            onBlur={() => {
              void saveEmail();
            }}
            placeholder="ton@email.com"
            className="h-9 w-full max-w-xs rounded-md border border-border bg-background px-3 text-sm disabled:opacity-40"
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {emailTo.trim()
            ? `Adresse enregistrée : ${emailTo.trim()}. Elle part avec la notification, à la même heure.`
            : "Aucune adresse enregistrée : seule la notification est envoyée."}
        </p>
        {!enabled && <Link to="/notifications" className="mt-3 inline-block text-xs text-gold hover:underline">Gérer les appareils autorisés</Link>}
      </section>

      {message && <p className="mt-4 rounded-xl border border-border bg-background/40 p-3 text-sm text-muted-foreground">{message}</p>}

      {!plan ? (
        <section className="mt-8 rounded-2xl border border-dashed border-border p-8 text-center">
          <FileText className="mx-auto h-6 w-6 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">Construis le plan pour lire les actions et télécharger les fichiers.</p>
        </section>
      ) : (
        <>
          <section className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => {
                void saveFile(actionPlanToMarkdown(plan), "text/markdown;charset=utf-8", `ethan-plan-action-${plan.generatedOn}.md`).catch(() => toast.error("Impossible de préparer le document."));
              }}
              className="inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 text-sm font-semibold"
            >
              <Download className="h-4 w-4" /> Plan complet (.md)
            </button>
            <button
              onClick={() => {
                void saveFile(actionPlanToCalendar(plan), "text/calendar;charset=utf-8", `ethan-actions-${plan.generatedOn}.ics`).catch(() => toast.error("Impossible de préparer le calendrier."));
              }}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm text-muted-foreground hover:border-gold/40 hover:text-gold"
            >
              <CalendarDays className="h-4 w-4" /> Calendrier 30 jours (.ics)
            </button>
          </section>

          <p className="mt-5 rounded-xl border border-border bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground">{plan.sourceNotice}</p>

          <section className="mt-8">
            <h2 className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">Aujourd’hui · {plan.generatedOn}</h2>
            <ol className="mt-4 space-y-2">
              {plan.today.map((task) => (
                <li key={task.id} className="rounded-xl border border-border bg-elevated p-4">
                  <div className="flex items-start gap-4">
                    <span className="w-12 shrink-0 text-sm tabular-nums text-gold">{task.time}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-medium">{task.title}</h3>
                        <span className="rounded border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                          {task.source === "saisie" ? "Saisie réelle" : "Proposition"}
                        </span>
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{task.detail}</p>
                      <p className="mt-2 text-[11px] text-muted-foreground">{task.durationMinutes} min · {task.objective}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className="mt-8 space-y-4" aria-label="Plan à court, moyen et long terme">
            {plan.phases.map((phase) => (
              <article key={phase.id} className="rounded-xl border border-border bg-elevated p-5">
                <h2 className="text-sm font-semibold">{phase.title}</h2>
                <p className="mt-2 text-xs text-gold">{phase.period}</p>
                <p className="mt-2 text-sm text-muted-foreground">Résultat visé : {phase.outcome}</p>
                <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                  {phase.actions.map((action) => <li key={action}>{action}</li>)}
                </ul>
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
