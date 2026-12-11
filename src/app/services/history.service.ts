import { Injectable, computed, inject, signal } from "@angular/core";
import { invoke } from "@tauri-apps/api/core";
import { save } from "@tauri-apps/plugin-dialog";
import { I18nService } from "./i18n.service";

/** Résumé affiché dans les récents (F1) et l'historique (F6), localisé à l'affichage. */
export interface DecisionSummary {
  id: number;
  /** Identifiant stable de l'outil (coin, number, draw, pros-cons) ; libellé brut pour les anciennes lignes. */
  toolId: string;
  tool: string;
  title: string;
  result: string;
  at: string;
  /** Date ISO de création. */
  createdAt: string;
  /** Données d'entrée enregistrées (pour rouvrir la décision). */
  details: Record<string, unknown>;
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

const PAGE_SIZE = 200;

const TOOL_LABELS: Record<string, string> = {
  coin: "tools.coin",
  number: "tools.number",
  draw: "tools.draw",
  wheel: "tools.wheel",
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
  /** Vrai s'il reste des décisions plus anciennes à charger. */
  readonly hasMore = signal(false);

  /** Charge depuis SQLite au démarrage (échec silencieux hors Tauri). */
  async load(): Promise<void> {
    try {
      const rows = await invoke<DecisionRow[]>("get_history", { limit: PAGE_SIZE });
      this.all.set(rows.map((r) => this.fromRow(r)));
      this.hasMore.set(rows.length === PAGE_SIZE);
    } catch {
      this.all.set([]);
      this.hasMore.set(false);
    }
  }

  /** Charge la page suivante (décisions plus anciennes). */
  async loadMore(): Promise<void> {
    const offset = this.all().length;
    const rows = await invoke<DecisionRow[]>("get_history", { limit: PAGE_SIZE, offset });
    this.all.update((list) => [...list, ...rows.map((r) => this.fromRow(r))]);
    this.hasMore.set(rows.length === PAGE_SIZE);
  }

  /**
   * Exporte l'historique complet (pas seulement la page chargée) en JSON ou texte.
   * Sous Tauri : dialogue « Enregistrer sous » natif ; navigateur : téléchargement.
   * Renvoie false si l'utilisateur annule.
   */
  async export(format: "json" | "txt"): Promise<boolean> {
    while (this.hasMore()) await this.loadMore();
    const list = this.entries();
    const content =
      format === "json"
        ? JSON.stringify(
            list.map((d) => ({
              id: d.id,
              tool: d.toolId,
              title: d.title,
              result: d.result,
              date: d.createdAt,
              details: d.details,
            })),
            null,
            2,
          )
        : list.map((d) => `${d.at} | ${d.tool} | ${d.title || d.result} | ${d.result}`).join("\n") + "\n";
    const name = `capricio-${new Date().toISOString().slice(0, 10)}.${format}`;
    if ("__TAURI_INTERNALS__" in window) {
      const path = await save({ defaultPath: name, filters: [{ name: format.toUpperCase(), extensions: [format] }] });
      if (!path) return false;
      await invoke("write_export", { path, content });
      return true;
    }
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return true;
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

  /** Supprime une décision ; renvoie la fonction qui la restaure (même id, même date). */
  async remove(id: number): Promise<() => Promise<void>> {
    const item = this.all().find((d) => d.id === id);
    await invoke("delete_history_entry", { id });
    this.all.update((list) => list.filter((d) => d.id !== id));
    return async () => {
      if (!item) return;
      await invoke("restore_decision", {
        decision: {
          id: item.id,
          typeOutil: item.tool,
          titre: item.title,
          dateCreation: item.createdAt,
          donneesEntree: JSON.stringify(item.details),
          resultat: Object.keys(item.result).length > 0 ? JSON.stringify(item.result) : item.rawResult,
        },
      });
      this.all.update((list) => [...list, item].sort((a, b) => b.id - a.id));
    };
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
    if ((d.tool === "draw" || d.tool === "wheel") && Array.isArray(options)) {
      title = this.i18n.t(options.length === 1 ? "draw.historyOne" : "draw.historyOther", { count: options.length });
    }

    let result = typeof d.result["resume"] === "string" ? d.result["resume"] : d.rawResult;
    const key = d.result["verdictKey"];
    if (typeof key === "string") {
      result = `${this.i18n.t("verdict." + key)} (${String(d.result["pour"])} vs ${String(d.result["contre"])})`;
    }

    const date = new Date(d.createdAt);
    const at = Number.isNaN(date.getTime()) ? d.createdAt : date.toLocaleString(this.i18n.locale());
    return { id: d.id, toolId: d.tool, tool, title, result, at, createdAt: d.createdAt, details: d.details };
  }
}
