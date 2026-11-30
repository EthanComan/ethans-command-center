# ETHAN Command Center — guide pour Claude

Lis d'abord `AGENTS.md` (règles techniques), `README.md`, `INDEPENDANCE.md` et `roadmap.md`.

- Stack : TanStack Start v1 (React 19, Vite 7), Tailwind v4 (`src/styles.css`), Supabase (auth + base, tables `public.ethan_*`, migrations dans `supabase/migrations`).
- Lancer : `npm install` puis `npm run dev:standalone` (build : `npm run build:standalone`). Copier `.env.example` en `.env`.
- Secrets serveur uniquement (jamais `VITE_`) : `GEMINI_API_KEY`, `GEMINI_MODEL`, `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH`, `ETHAN_BUILDER_OWNER_ID`, clés VAPID, `SUPABASE_SERVICE_ROLE_KEY`.
- Tests : `node --test --experimental-strip-types src/lib/*.test.ts`.
- Règles produit : aucune donnée fictive ; Dashboard = KPIs, Planning = agenda, Habitudes = checklist ; "Renaître" = projet humanitaire pour femmes victimes de violences ; métier = immobilier neuf VEFA + prestige/off-market ; ETHAN agit en directeur commercial.
- Restant (voir roadmap.md) : Google sign-in hors Lovable demande tes propres identifiants Google dans Supabase ; jeton GitHub "Contents: write" pour le Builder ; enregistrer un appareil pour les notifications ; brancher Dashboard/Business/Planning sur les tables réelles.
