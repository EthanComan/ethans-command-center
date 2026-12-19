import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MAX_STRATEGY_LENGTH, strategyContext, validateStrategy } from "./director-strategy.ts";

describe("plan privé du Directeur", () => {
  it("refuse un plan vide", () => assert.throws(() => validateStrategy("  ")));
  it("refuse un plan trop long au lieu de prétendre l’avoir lu intégralement", () => assert.throws(() => validateStrategy("a".repeat(MAX_STRATEGY_LENGTH + 1))));
  it("conserve le texte fourni sans ajouter de revenu réalisé", () => assert.equal(validateStrategy("  Hôtel Monaco : NDA à vérifier  "), "Hôtel Monaco : NDA à vérifier"));
  it("signale un document absent", () => assert.match(strategyContext(null), /document absent/));
  it("sépare les déclarations documentaires des encaissements et protège la confidentialité", () => {
    const context = strategyContext("Objectif 400 000 €, fonds 1 hors Monaco, fonds 2 Monaco.");
    assert.match(context, /ne prouve un revenu encaissé/);
    assert.match(context, /Ne mélange jamais les critères/);
    assert.match(context, /sans autorisation/);
    assert.match(context, /pas résultats vérifiés/);
  });
});