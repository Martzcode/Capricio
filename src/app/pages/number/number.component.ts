import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { HistoryService } from "../../services/history.service";
import { I18nService } from "../../services/i18n.service";
import { NumberService } from "../../services/number.service";
import { asInt, readReopen } from "../../services/reopen";
import { ToastService } from "../../services/toast.service";

/**
 * F3 — Nombre aléatoire (§7.2, §5.2) : bornes min/max, tirage uniforme,
 * mini-historique des 5 derniers dans l'écran. `Entrée` = tirer (submit natif).
 * "Sans répétition" : ensemble de session côté frontend (V1, cf. plan §6) —
 * couvre aussi l'exclusion du dernier résultat.
 */
@Component({
  selector: "app-number",
  imports: [RouterLink],
  templateUrl: "./number.component.html",
  styleUrl: "./number.component.css",
})
export class NumberComponent {
  private readonly numbers = inject(NumberService);
  private readonly history = inject(HistoryService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly min = signal(1);
  readonly max = signal(100);
  readonly withoutRepetition = signal(false);
  readonly value = signal<number | null>(null);
  readonly tail = signal<number[]>([]);
  private readonly drawn = new Set<number>();
  /** Saisie invalide en cours par borne (signalée au tirage, pas à chaque frappe). */
  private readonly invalid: Record<"min" | "max", string | null> = { min: null, max: null };

  constructor() {
    const r = readReopen();
    const lo = r ? asInt(r.details["min"]) : null;
    const hi = r ? asInt(r.details["max"]) : null;
    if (lo !== null && hi !== null) {
      this.min.set(lo);
      this.max.set(hi);
    }
  }

  setBound(which: "min" | "max", raw: string): void {
    const text = raw.trim();
    const v = Number.parseInt(text, 10);
    if (!/^-?\d+$/.test(text) || !Number.isSafeInteger(v)) {
      this.invalid[which] = text;
      return;
    }
    this.invalid[which] = null;
    const current = which === "min" ? this.min() : this.max();
    if (v !== current) this.drawn.clear();
    if (which === "min") this.min.set(v);
    else this.max.set(v);
  }

  toggleRepetition(): void {
    this.withoutRepetition.update((v) => !v);
    this.drawn.clear();
  }

  async draw(): Promise<void> {
    for (const which of ["min", "max"] as const) {
      const bad = this.invalid[which];
      if (bad !== null) {
        this.toast.show(
          bad === "" ? this.i18n.t("number.requiredInt") : this.i18n.t("number.notInteger", { value: bad }),
          "error",
        );
        return;
      }
    }
    const lo = this.min();
    const hi = this.max();
    try {
      let v = await this.drawFresh(lo, hi);
      if (this.withoutRepetition()) {
        const span = hi - lo + 1;
        if (this.drawn.size >= span) {
          this.drawn.clear();
          this.toast.show(this.i18n.t("number.reset"), "info");
        }
        let guard = 0;
        while (this.drawn.has(v) && guard++ < 100) v = await this.drawFresh(lo, hi);
        // Repli garanti : première valeur libre à partir de v (la plage n'est pas épuisée).
        for (let i = 0; this.drawn.has(v) && i < span; i++) v = v >= hi ? lo : v + 1;
        this.drawn.add(v);
      }
      this.value.set(v);
      this.tail.update((t) => [v, ...t].slice(0, 5));
      await this.history.add({
        tool: "number",
        title: `${lo} – ${hi}`,
        resume: String(v),
        details: { min: lo, max: hi, value: v },
      });
    } catch (e) {
      this.toast.show(typeof e === "string" ? e : this.i18n.t("number.error"), "error");
    }
  }

  private drawFresh(lo: number, hi: number): Promise<number> {
    return this.numbers.draw(lo, hi).then((r) => r.value);
  }
}
