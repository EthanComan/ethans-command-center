import assert from "node:assert/strict";
import { test } from "node:test";

import { escapeHtml, isEmailLike, markdownToHtml, shouldSendActionPlanEmail } from "./email.ts";

test("une adresse valide seule déclenche l'envoi email", () => {
  assert.equal(shouldSendActionPlanEmail({ email_to: "comanharmonyimmo@outlook.fr" }), true);
});

test("aucune adresse, une adresse vide ou malformée n déclenchent aucun envoi", () => {
  assert.equal(shouldSendActionPlanEmail({ email_to: null }), false);
  assert.equal(shouldSendActionPlanEmail({ email_to: "   " }), false);
  assert.equal(shouldSendActionPlanEmail({ email_to: "pas-une-adresse" }), false);
  assert.equal(isEmailLike("a@b"), false);
});

test("le markdown du plan devient un HTML structuré", () => {
  const html = markdownToHtml(
    ["# ETHAN — Plan d’action de vie", "", "## Aujourd’hui", "- [ ] **06:30 · Trancher la priorité**", "> Source réelle"].join("\n"),
  );

  assert.match(html, /<h1>ETHAN — Plan d’action de vie<\/h1>/);
  assert.match(html, /<h2>Aujourd’hui<\/h2>/);
  assert.match(html, /<li><input type="checkbox" disabled \/> <strong>06:30 · Trancher la priorité<\/strong><\/li>/);
  assert.match(html, /<blockquote>Source réelle<\/blockquote>/);
});

test("le HTML échappe le contenu qui vient de la base", () => {
  const html = markdownToHtml("- <script>alert(1)</script>");
  assert.equal(html.includes("<script>"), false);
  assert.match(html, /&lt;script&gt;/);
});

test("escapeHtml neutralise les caractères HTML", () => {
  assert.equal(escapeHtml('<a href="x">&</a>'), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
});
