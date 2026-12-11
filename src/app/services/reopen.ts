/** Données d'une décision à rouvrir dans son outil (passées via l'état de navigation). */
export interface ReopenData {
  title: string;
  details: Record<string, unknown>;
}

/** Lit l'état de navigation courant ; `null` si l'outil n'est pas ouvert depuis l'historique. */
export function readReopen(): ReopenData | null {
  const st = (window.history.state as { reopen?: unknown } | null)?.reopen;
  if (typeof st !== "object" || st === null) return null;
  const r = st as { title?: unknown; details?: unknown };
  if (typeof r.details !== "object" || r.details === null) return null;
  return { title: typeof r.title === "string" ? r.title : "", details: r.details as Record<string, unknown> };
}

export function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

export function asInt(v: unknown): number | null {
  return typeof v === "number" && Number.isSafeInteger(v) ? v : null;
}
