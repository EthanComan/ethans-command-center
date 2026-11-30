import { Link } from "@tanstack/react-router";

/** Affiché quand l'historique ne se charge pas : sinon l'envoi reste bloqué sans explication. */
export function HistoryError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mb-2 flex flex-wrap items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      <span>Impossible de charger la conversation (session expirée ou réseau).</span>
      <button type="button" className="underline" onClick={onRetry}>Réessayer</button>
      <Link to="/auth" className="underline">Se reconnecter</Link>
    </div>
  );
}
