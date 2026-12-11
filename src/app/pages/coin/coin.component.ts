import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CoinService, CoinResult } from "../../services/coin.service";
import { HistoryService } from "../../services/history.service";
import { I18nService } from "../../services/i18n.service";
import { asStringArray, readReopen } from "../../services/reopen";
import { ToastService } from "../../services/toast.service";

const FLIP_MS = 900;
/** Tours complets minimum/maximum (bonus) avant de s'arrêter sur la face tirée. */
const MIN_TURNS = 4;
const EXTRA_TURNS = 3;
const MAX_RECENT = 12;

interface Throw {
  n: number;
  side: 0 | 1;
  label: string;
  initial: string;
}

/**
 * F2 — Pile ou face (§7.1, §5.2) : pièce 3D cliquable (ou bouton), vol < 1 s,
 * rejouer en 1 clic. `Entrée` dans le formulaire relance (submit natif).
 * Historique persisté (F6) + pastilles des derniers lancers.
 */
@Component({
  selector: "app-coin",
  imports: [RouterLink],
  templateUrl: "./coin.component.html",
  styleUrl: "./coin.component.css",
})
export class CoinComponent {
  private readonly coin = inject(CoinService);
  private readonly history = inject(HistoryService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly labelA = signal(this.i18n.t("coin.defaultA"));
  readonly labelB = signal(this.i18n.t("coin.defaultB"));
  readonly result = signal<CoinResult | null>(null);
  readonly flipping = signal(false);
  /** Série en cours : nombre de fois de suite où le même côté est sorti. */
  readonly streak = signal(0);
  /** Angle de la pièce autour de l'axe horizontal : 0° = face 1 (logo), 180° = face 2 (nom), modulo 360°. */
  readonly rotation = signal(0);
  /** Tranches de la pièce (profondeur Z en px) : visibles quand elle est de profil. */
  readonly layers = [-6, -4, -2, 0, 2, 4, 6];
  /** Derniers lancers (le plus récent en dernier), réinitialisés si un libellé change. */
  readonly recent = signal<Throw[]>([]);
  private throwCount = 0;

  constructor() {
    const r = readReopen();
    const labels = r ? asStringArray(r.details["labels"]) : [];
    if (labels.length === 2) {
      this.labelA.set(labels[0]);
      this.labelB.set(labels[1]);
    }
  }

  setLabel(which: 0 | 1, value: string): void {
    if (which === 0) this.labelA.set(value);
    else this.labelB.set(value);
    this.streak.set(0);
    this.recent.set([]);
  }

  async flip(): Promise<void> {
    if (this.flipping()) return;
    this.flipping.set(true);
    try {
      const res = await this.coin.flip([this.labelA(), this.labelB()]);
      // Suspens = durée de l'animation ; nul si animations désactivées.
      const wait = this.animationsOff() ? 0 : FLIP_MS;
      // La pièce s'arrête sur la face tirée par Rust ; le nombre de tours varie à chaque lancer.
      const side: 0 | 1 = res.index === 1 ? 1 : 0;
      const current = this.rotation();
      const base = current - (((current % 360) + 360) % 360);
      const turns = MIN_TURNS + Math.floor(Math.random() * (EXTRA_TURNS + 1));
      this.rotation.set(base + 360 * turns + (side === 1 ? 180 : 0));
      setTimeout(() => {
        this.streak.update((n) => (this.result()?.winner === res.winner ? n + 1 : 1));
        this.result.set(res);
        this.recent.update((list) =>
          [...list, { n: ++this.throwCount, side, label: res.winner, initial: Array.from(res.winner)[0] ?? "" }].slice(
            -MAX_RECENT,
          ),
        );
        this.flipping.set(false);
        this.history
          .add({
            tool: "coin",
            title: `${this.labelA()} / ${this.labelB()}`,
            resume: res.winner,
            details: { labels: [this.labelA(), this.labelB()], winner: res.winner },
          })
          .catch((e: unknown) =>
            this.toast.show(typeof e === "string" ? e : this.i18n.t("common.historyError"), "error"),
          );
      }, wait);
    } catch (e) {
      this.flipping.set(false);
      this.toast.show(typeof e === "string" ? e : this.i18n.t("coin.error"), "error");
    }
  }

  private animationsOff(): boolean {
    return (
      document.documentElement.dataset["animations"] === "off" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }
}
