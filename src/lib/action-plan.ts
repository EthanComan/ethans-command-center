export const CONFIRMED_OBJECTIVES = [
  "Objectif financier central : 400 000 € par mois.",
  "Renaître : aider des femmes victimes de violences, d’agressions ou de traumatismes à se reconstruire.",
  "Devenir l’homme capable de construire la vie choisie : leadership, discipline, vision, caractère, compétences, spiritualité, santé et capacité à bâtir.",
] as const;

export interface GoalInput {
  id: string;
  title: string;
  description: string | null;
  horizon: string;
  target_date: string | null;
  target_value: number | null;
  current_value: number | null;
  unit: string | null;
  status: string;
}

export interface TaskInput {
  id: string;
  title: string;
  detail: string | null;
  due_on: string | null;
  priority: string;
  status: string;
}

export interface HabitInput {
  id: string;
  title: string;
  detail: string | null;
  time_of_day: string | null;
  active: boolean;
}

export interface ActionPlanTask {
  id: string;
  title: string;
  detail: string;
  time: string;
  durationMinutes: number;
  objective: string;
  source: "saisie" | "proposition";
}

export interface ActionPlanPhase {
  id: "court" | "moyen" | "long";
  title: string;
  period: string;
  outcome: string;
  actions: string[];
}

export interface ActionPlan {
  generatedOn: string;
  confirmedObjectives: string[];
  sourceNotice: string;
  recordedGoals: GoalInput[];
  today: ActionPlanTask[];
  phases: ActionPlanPhase[];
}

export interface ActionPlanInput {
  goals: GoalInput[];
  tasks: TaskInput[];
  habits: HabitInput[];
}

const BUSINESS_FOCUS = [
  "Prospection active : identifier des prospects correspondant à ton activité VEFA, préparer la liste et mener un bloc de prise de contact sans distraction.",
  "Vente par téléphone : travailler découverte, écoute, qualification et objections ; noter après chaque échange ce qui doit être amélioré.",
  "Compréhension du projet : préparer une trame de questions sur motivations, budget, financement, situation et priorités avant de proposer un bien.",
  "Recherche et présentation : comparer objectivement les options neuves disponibles et préparer une présentation qui projette le client dans son projet.",
  "Réseau et recommandation : contacter des partenaires et promoteurs, proposer une collaboration claire et demander une introduction pertinente.",
  "Acquisition : préparer un contenu utile sur l’immobilier neuf ou le prestige, puis le diffuser auprès de ton audience réelle.",
  "Revue commerciale : mesurer les actions réellement réalisées et choisir le point de vente à renforcer la semaine suivante.",
] as const;

const MISSION_FOCUS = [
  "Rédiger ou améliorer un paragraphe de la charte fondatrice de Renaître : mission, valeurs, limites et engagements.",
  "Identifier un professionnel qualifié à contacter pour réfléchir au cadre d’accompagnement, sans promettre une prise en charge que Renaître ne peut pas encore offrir.",
  "Préparer une liste de partenaires potentiels et une demande d’échange précise, respectueuse et vérifiable.",
  "Écrire le modèle de financement à faire valider : ressources, affectation, transparence et suivi des fonds.",
  "Formaliser le parcours de reconstruction envisagé avec les compétences professionnelles nécessaires et les limites éthiques.",
  "Préparer un contenu de sensibilisation responsable, sans témoignage ni donnée personnelle non autorisée.",
  "Faire la revue de la mission : une avancée réelle, un apprentissage et la prochaine action concrète.",
] as const;

function localDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function proposedTasks(date: Date, goals: GoalInput[]): ActionPlanTask[] {
  const weekday = date.getUTCDay();
  const focus = BUSINESS_FOCUS[weekday] ?? BUSINESS_FOCUS[0];
  const mission = MISSION_FOCUS[weekday] ?? MISSION_FOCUS[0];
  const closestGoal = [...goals]
    .filter((goal) => goal.status === "actif")
    .sort((a, b) => (a.target_date ?? "9999-12-31").localeCompare(b.target_date ?? "9999-12-31"))[0];

  return [
    {
      id: "intention",
      title: "Trancher la priorité du jour",
      detail: "Lire les actions, choisir celle qui a le plus d’effet domino et retirer toute distraction avant de commencer.",
      time: "06:30",
      durationMinutes: 10,
      objective: "Discipline et vision",
      source: "proposition",
    },
    {
      id: "sante",
      title: "Entretenir le corps au service de la mission",
      detail: "Faire la séance ou la marche prévue, sans ajouter un objectif de performance non validé par ton suivi de santé.",
      time: "07:00",
      durationMinutes: 45,
      objective: "Santé et constance",
      source: "proposition",
    },
    {
      id: "business",
      title: "Exécuter le bloc commercial prioritaire",
      detail: focus,
      time: "08:30",
      durationMinutes: 90,
      objective: "Cap vers 400 000 € par mois",
      source: "proposition",
    },
    {
      id: "goal",
      title: closestGoal ? `Faire avancer : ${closestGoal.title}` : "Ancrer les objectifs dans la réalité",
      detail: closestGoal
        ? "Produire un résultat observable aujourd’hui, puis enregistrer la progression réelle sans estimer de pourcentage arbitraire."
        : "Enregistrer tes objectifs réels, leur échéance, leur valeur cible et leur valeur actuelle. Aucun chiffre n’est présumé.",
      time: "11:00",
      durationMinutes: 60,
      objective: closestGoal?.title ?? "Objectifs de vie enregistrés",
      source: "proposition",
    },
    {
      id: "competence",
      title: "Renforcer une compétence décisive",
      detail: "Pendant 30 minutes, travailler la vente par téléphone, la connaissance VEFA, le leadership ou la capacité à bâtir ; terminer par une application concrète.",
      time: "14:00",
      durationMinutes: 30,
      objective: "Devenir l’homme choisi",
      source: "proposition",
    },
    {
      id: "renaitre",
      title: "Construire Renaître par une action concrète",
      detail: mission,
      time: "16:30",
      durationMinutes: 30,
      objective: "Mission Renaître",
      source: "proposition",
    },
    {
      id: "revue",
      title: "Faire la revue et préparer demain",
      detail: "Noter ce qui est réellement terminé, ce qui a échoué, la leçon et la première action de demain. Ne rien marquer comme accompli sans preuve.",
      time: "21:00",
      durationMinutes: 15,
      objective: "Mémoire, caractère et progression",
      source: "proposition",
    },
  ];
}

export function buildActionPlan(input: ActionPlanInput, now: Date): ActionPlan {
  const generatedOn = localDate(now);
  const goals = input.goals.filter((goal) => goal.status === "actif");
  const recordedTasks: ActionPlanTask[] = input.tasks
    .filter((task) => task.status !== "termine" && task.status !== "annule")
    .filter((task) => task.due_on === null || task.due_on <= generatedOn)
    .map((task, index) => ({
      id: `task-${task.id}`,
      title: task.title,
      detail: task.detail ?? "Tâche que tu as réellement enregistrée.",
      time: `${String(9 + Math.floor(index / 2)).padStart(2, "0")}:${index % 2 === 0 ? "15" : "45"}`,
      durationMinutes: 30,
      objective: "Tâche enregistrée",
      source: "saisie",
    }));
  const recordedHabits: ActionPlanTask[] = input.habits
    .filter((habit) => habit.active)
    .map((habit) => ({
      id: `habit-${habit.id}`,
      title: habit.title,
      detail: habit.detail ?? "Habitude que tu as réellement enregistrée.",
      time: habit.time_of_day?.slice(0, 5) ?? "18:30",
      durationMinutes: 15,
      objective: "Constance enregistrée",
      source: "saisie",
    }));

  return {
    generatedOn,
    confirmedObjectives: [...CONFIRMED_OBJECTIVES],
    sourceNotice: "Les objectifs confirmés viennent de tes instructions. Les tâches marquées « saisie » viennent de ta base. Toutes les autres sont des actions proposées, jamais des résultats ou des données constatées.",
    recordedGoals: goals,
    today: [...recordedTasks, ...recordedHabits, ...proposedTasks(now, goals)].sort((a, b) => a.time.localeCompare(b.time)),
    phases: [
      {
        id: "court",
        title: "Court terme — installer l’exécution",
        period: "7 prochains jours",
        outcome: "Des objectifs réels, une mesure de départ et une routine commerciale tenue.",
        actions: [
          "Enregistrer chaque objectif de vie avec son échéance et sa situation actuelle réelle ; supprimer mentalement tout chiffre d’exemple.",
          "Mesurer le revenu mensuel actuel et la commission moyenne réelle avant de calculer le nombre d’opérations nécessaire pour viser 400 000 € par mois.",
          "Tenir chaque jour le bloc commercial prioritaire et consigner les prises de contact, conversations, rendez-vous et ventes réellement obtenus.",
          "Choisir un point précis de vente par téléphone à améliorer et le retravailler à partir de conversations réelles.",
          "Rédiger la première version de la charte Renaître et identifier les compétences professionnelles indispensables.",
          "Faire une revue quotidienne écrite : action terminée, preuve, écart, leçon et action suivante.",
        ],
      },
      {
        id: "moyen",
        title: "Moyen terme — construire une machine mesurable",
        period: "90 prochains jours",
        outcome: "Une acquisition répétable, une vente mieux maîtrisée et une mission structurée.",
        actions: [
          "Comparer chaque semaine les taux de transformation réels et concentrer l’effort sur l’étape qui limite le plus les ventes.",
          "Documenter le processus complet : prospect, appel, découverte du projet, recherche, présentation, vente et suivi jusqu’à la livraison.",
          "Développer les canaux d’acquisition un par un et ne conserver que ceux dont les résultats sont effectivement mesurés.",
          "Construire un réseau de promoteurs, partenaires et prescripteurs avec des échanges réguliers et des engagements tenus.",
          "Faire valider le cadre juridique, éthique, financier et professionnel de Renaître avant toute promesse d’accompagnement.",
          "Renforcer chaque semaine une dimension de l’homme choisi et conserver une preuve observable de progression.",
        ],
      },
      {
        id: "long",
        title: "Long terme — bâtir sans fragiliser la mission",
        period: "12 mois et au-delà",
        outcome: "Une organisation capable de grandir, un patrimoine suivi et une œuvre durable.",
        actions: [
          "Rétroplanifier le cap de 400 000 € par mois à partir des commissions et taux de transformation réellement constatés, puis réviser le plan chaque trimestre.",
          "Déléguer seulement les processus déjà documentés et mesurés ; recruter selon la charge et la rentabilité réelles, jamais selon des prévisions inventées.",
          "Constituer des systèmes de mémoire commerciale, de formation et de contrôle qualité pour devenir une référence nationale.",
          "Suivre patrimoine, réserves et engagements avec des montants vérifiés avant de financer davantage Renaître.",
          "Déployer Renaître par étapes validées, avec gouvernance, transparence et professionnels qualifiés.",
          "Relire régulièrement la trajectoire : chaque réussite doit renforcer l’homme choisi et servir la mission, pas seulement augmenter un chiffre.",
        ],
      },
    ],
  };
}

export function actionPlanToMarkdown(plan: ActionPlan): string {
  const lines = [
    "# ETHAN — Plan d’action de vie",
    "",
    `Date du plan quotidien : ${plan.generatedOn}`,
    "",
    "> " + plan.sourceNotice,
    "",
    "## Objectifs confirmés",
    ...plan.confirmedObjectives.map((objective) => `- ${objective}`),
    "",
    "## Objectifs réellement enregistrés",
  ];
  if (plan.recordedGoals.length === 0) lines.push("Aucun objectif enregistré dans la base à cette date.");
  for (const goal of plan.recordedGoals) {
    const measure = goal.target_value === null ? "cible non renseignée" : `${goal.current_value ?? "non renseignée"} / ${goal.target_value}${goal.unit ? ` ${goal.unit}` : ""}`;
    lines.push(`- **${goal.title}** — ${goal.horizon} ; échéance : ${goal.target_date ?? "non renseignée"} ; mesure : ${measure}.`);
  }
  lines.push("", "## Aujourd’hui — uniquement les actions à faire");
  for (const task of plan.today) {
    lines.push(`- [ ] **${task.time} · ${task.title}** (${task.durationMinutes} min ; ${task.source === "saisie" ? "saisie réelle" : "proposition"})`, `  ${task.detail}`, `  *Pourquoi : ${task.objective}.*`);
  }
  for (const phase of plan.phases) {
    lines.push("", `## ${phase.title}`, `**Période : ${phase.period}. Résultat visé : ${phase.outcome}**`, ...phase.actions.map((action) => `- [ ] ${action}`));
  }
  lines.push("", "## Règle de suivi", "Ne cocher que ce qui est réellement terminé. Remplacer chaque estimation par une donnée constatée dès qu’elle existe.", "");
  return lines.join("\n");
}

function calendarEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function calendarStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function actionPlanToCalendar(plan: ActionPlan, days = 30): string {
  const start = new Date(`${plan.generatedOn}T00:00:00.000Z`);
  const stamp = calendarStamp(new Date());
  const events: string[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const date = addDays(start, offset);
    const day = localDate(date).replace(/-/g, "");
    const tasks = buildActionPlan({ goals: plan.recordedGoals, tasks: [], habits: [] }, date).today;
    const todaysRecorded = offset === 0 ? plan.today.filter((task) => task.source === "saisie") : [];
    for (const task of [...todaysRecorded, ...tasks]) {
      const [hour = "0", minute = "0"] = task.time.split(":");
      const begin = new Date(`${localDate(date)}T${hour.padStart(2, "0")}:${minute.padStart(2, "0")}:00.000Z`);
      const end = new Date(begin.getTime() + task.durationMinutes * 60_000);
      const time = (value: Date) => value.toISOString().slice(11, 19).replace(/:/g, "");
      events.push(
        "BEGIN:VEVENT",
        `UID:${task.id}-${day}@ethan.local`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${day}T${time(begin)}`,
        `DTEND:${day}T${time(end)}`,
        `SUMMARY:${calendarEscape(task.title)}`,
        `DESCRIPTION:${calendarEscape(`${task.detail}\nPourquoi : ${task.objective}\nSource : ${task.source === "saisie" ? "saisie réelle" : "action proposée"}`)}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT",
      );
    }
  }
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ETHAN//Plan d action//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...events, "END:VCALENDAR", ""].join("\r\n");
}

export function localClock(now: Date, timezone: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("fr-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return { date: `${read("year")}-${read("month")}-${read("day")}`, time: `${read("hour")}:${read("minute")}` };
}

export function isActionPlanDue(now: Date, sendTime: string, timezone: string): boolean {
  try {
    return localClock(now, timezone).time === sendTime;
  } catch {
    return false;
  }
}
