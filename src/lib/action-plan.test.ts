import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  actionPlanToCalendar,
  actionPlanToMarkdown,
  buildActionPlan,
  isActionPlanDue,
} from "./action-plan.ts";

const now = new Date("2026-12-14T08:00:00.000Z");

describe("plan d’action ETHAN", () => {
  it("conserve le cap confirmé de 400 000 € par mois et la mission Renaître", () => {
    const plan = buildActionPlan({ goals: [], tasks: [], habits: [] }, now);
    assert.ok(plan.confirmedObjectives.some((objective) => objective.includes("400 000 € par mois")));
    assert.ok(plan.confirmedObjectives.some((objective) => objective.includes("femmes victimes de violences")));
  });

  it("n’invente ni objectif enregistré ni chiffre de progression quand la base est vide", () => {
    const plan = buildActionPlan({ goals: [], tasks: [], habits: [] }, now);
    assert.equal(plan.recordedGoals.length, 0);
    const markdown = actionPlanToMarkdown(plan);
    assert.ok(markdown.includes("Aucun objectif enregistré"));
    assert.ok(!markdown.includes("Alpha Ventures"));
    assert.ok(!markdown.includes("250 K€"));
  });

  it("reprend uniquement les vraies tâches dues et distingue les propositions", () => {
    const plan = buildActionPlan({
      goals: [],
      tasks: [
        { id: "1", title: "Appeler le partenaire confirmé", detail: null, due_on: "2026-12-14", priority: "haute", status: "a_faire" },
        { id: "2", title: "Tâche future", detail: null, due_on: "2026-12-20", priority: "normale", status: "a_faire" },
        { id: "3", title: "Tâche terminée", detail: null, due_on: "2026-12-14", priority: "normale", status: "termine" },
      ],
      habits: [],
    }, now);
    assert.equal(plan.today.filter((task) => task.source === "saisie").length, 1);
    assert.equal(plan.today.find((task) => task.id === "task-1")?.title, "Appeler le partenaire confirmé");
    assert.ok(plan.today.filter((task) => task.source === "proposition").every((task) => task.objective.length > 0));
  });

  it("produit un calendrier de trente jours sans dossier commercial", () => {
    const plan = buildActionPlan({ goals: [], tasks: [], habits: [] }, now);
    const calendar = actionPlanToCalendar(plan);
    assert.equal((calendar.match(/BEGIN:VEVENT/g) ?? []).length, 210);
    assert.ok(calendar.includes("DTSTART:20261214T063000"));
    assert.ok(calendar.includes("DTSTART:20270112T063000"));
    assert.ok(!calendar.includes("Trochu"));
    assert.ok(!calendar.includes("Aream"));
  });

  it("déclenche le plan à 06 h 30 à Paris en hiver comme en été", () => {
    assert.equal(isActionPlanDue(new Date("2026-12-14T05:30:00.000Z"), "06:30", "Europe/Paris"), true);
    assert.equal(isActionPlanDue(new Date("2026-06-14T04:30:00.000Z"), "06:30", "Europe/Paris"), true);
    assert.equal(isActionPlanDue(new Date("2026-12-14T05:31:00.000Z"), "06:30", "Europe/Paris"), false);
  });
});
