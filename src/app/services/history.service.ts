import { Injectable, computed, inject, signal } from "@angular/core";
import { invoke } from "@tauri-apps/api/core";
import { I18nService } from "./i18n.service";

/** Résumé affiché dans les récents (F1) et l'historique (F6), localisé à l'affichage. */
export interface DecisionSummary {
  id: number;
  tool: string;
  title: string;
  result: string;
  at: string;
}

/** Ligne brute SQLite (clés camelCase via `rename_all`). */
interface DecisionRow {
  id: number;
  typeOutil: string;
  titre: string;
  dateCreation: string;
  donneesEntree: string;
  resultat: string;
}

/** Décision stockée, indépendante de la langue (identifiants, pas de libellés traduits). */
interface StoredDecision {
  id: number;
  tool: string;
  title: string;
  createdAt: string;
  details: Record<string, unknown>;
  result: Record<string, unknown>;
  rawResult: string;
}

const TOOL_LABELS: Record<string, string> = {
  coin: "tools.coin",
  number: "tools.number",
  draw: "tools.draw",
  "pros-cons": "tools.prosCons",
};

function parseObject(text: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    /* valeur brute (ligne legacy) */
  }
  return {};
}

/**
 * F6 — Historique persisté (§5.3, §9.1 V1) : SQLite via IPC, journal chrono,
 * suppression unitaire + effacement complet. Les libellés (outil, titre
 * généré, verdict, date) sont calculés à l'affichage : ils suivent la langue
 * courante. Hors Tauri (navigateur) : historique vide, l'enregistrement
 * signale une erreur.
 */
@Injectable({ providedIn: "root" })
export class HistoryService {
  private readonly i18n = inject(I18nService);
  private readonly all = signal<StoredDecision[]>([]);
  /** Journal complet pour la page Historique. */
  readonly entries = computed(() => this.all().map((d) => this.toSummary(d)));
  /** Les 3 dernières pour l'accueil (§5.1). */
  readonly recent3 = computed(() => this.entries().slice(0, 3));

  /** Charge depuis SQLite au démarrage (échec silencieux hors Tauri). */
  async load(): Promise<void> {
    try {
      const rows = await invoke<DecisionRow[]>("get_history", { limit: 200 });
      this.all.set(rows.map((r) => this.fromRow(r)));
    } catch {
      this.all.set([]);
    }
  }

  /** Sauvegarde auto après chaque décision (§13.2). `tool` = identifiant (coin, number, draw, pros-cons). */
  async add(input: {
    tool: string;
    title: string;
    resume: string;
    details: Record<string, unknown>;
    extra?: Record<string, unknown>;
  }): Promise<void> {
    const result = { resume: input.resume, ...input.extra };
    try {
      const id = await invoke<number>("save_decision", {
        typeOutil: input.tool,
        titre: input.title,
        donneesEntree: input.details,
        resultat: result,
      });
      const stored: StoredDecision = {
        id,
        tool: input.tool,
        title: input.title,
        createdAt: new Date().toISOString(),
        details: input.details,
        result,
        rawResult: input.resume,
      };
      this.all.update((list) => [stored, ...list]);
    } catch {
      throw this.i18n.t("common.historyError");
    }
  }

  async remove(id: number): Promise<void> {
    await invoke("delete_history_entry", { id });
    this.all.update((list) => list.filter((d) => d.id !== id));
  }

  async clear(): Promise<void> {
    await invoke("clear_history", {});
    this.all.set([]);
  }

  private fromRow(row: DecisionRow): StoredDecision {
    return {
      id: row.id,
      tool: row.typeOutil,
      title: row.titre,
      createdAt: row.dateCreation,
      details: parseObject(row.donneesEntree),
      result: parseObject(row.resultat),
      rawResult: row.resultat,
    };
  }

  private toSummary(d: StoredDecision): DecisionSummary {
    const labelKey = TOOL_LABELS[d.tool];
    const tool = labelKey ? this.i18n.t(labelKey) : d.tool; // legacy : libellé déjà traduit

    let title = d.title;
    const options = d.details["options"];
    if (d.tool === "draw" && Array.isArray(options)) {
      title = this.i18n.t(options.length === 1 ? "draw.historyOne" : "draw.historyOther", { count: options.length });
    }

    let result = typeof d.result["resume"] === "string" ? d.result["resume"] : d.rawResult;
    const key = d.result["verdictKey"];
    if (typeof key === "string") {
      result = `${this.i18n.t("verdict." + key)} (${String(d.result["pour"])} vs ${String(d.result["contre"])})`;
    }

    const date = new Date(d.createdAt);
    const at = Number.isNaN(date.getTime()) ? d.createdAt : date.toLocaleString(this.i18n.locale());
    return { id: d.id, tool, title, result, at };
  }
}
