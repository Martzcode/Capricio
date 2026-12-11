import { Component, ElementRef, OnDestroy, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { HistoryService } from "../../services/history.service";
import { I18nService } from "../../services/i18n.service";
import { NumberService } from "../../services/number.service";
import { asInt, readReopen } from "../../services/reopen";
import { ToastService } from "../../services/toast.service";

const MAX_SPAN = 1_000_000_000;
const ROLL_MS = 700;
const ROLL_TICK_MS = 55;

type Bound = "min" | "max";

/** Entier valide, ou clé de message d'erreur (+ valeur affichée). */
function parseBound(raw: string): { value: number } | { error: string; text: string } {
  const text = raw.trim();
  if (text === "") return { error: "number.requiredInt", text };
  const value = Number.parseInt(text, 10);
  if (!/^-?\d+$/.test(text) || !Number.isSafeInteger(value)) return { error: "number.notInteger", text };
  return { value };
}

/**
 * F3 — Nombre aléatoire (§7.2, §5.2) : bornes min/max, tirage uniforme,
 * mini-historique des 5 derniers dans l'écran. `Entrée` = tirer (submit natif).
 * Erreurs de saisie affichées sous le champ concerné. "Sans répétition" :
 * ensemble de session côté frontend (V1, cf. plan §6).
 */
@Component({
  selector: "app-number",
  imports: [RouterLink],
  templateUrl: "./number.component.html",
  styleUrl: "./number.component.css",
})
export class NumberComponent implements OnDestroy {
  private readonly numbers = inject(NumberService);
  private readonly history = inject(HistoryService);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly i18n = inject(I18nService);
  private rollTimer: ReturnType<typeof setInterval> | undefined;

  /** Valeurs initiales des champs (non réactives : la saisie en cours n'est jamais réécrite). */
  readonly initial: Record<Bound, number> = { min: 1, max: 100 };
  private readonly raw = signal<Record<Bound, string>>({ min: "1", max: "100" });
  readonly withoutRepetition = signal(false);
  /** Dernier résultat validé (liste des 5 derniers). */
  readonly value = signal<number | null>(null);
  /** Valeur affichée : défile pendant l'animation puis se fixe sur le résultat. */
  readonly shown = signal<number | null>(null);
  readonly rolling = signal(false);
  readonly tail = signal<number[]>([]);
  private readonly drawn = new Set<number>();

  private readonly parsed = computed(() => ({
    min: parseBound(this.raw().min),
    max: parseBound(this.raw().max),
  }));

  /** Message d'erreur localisé par champ (null si valide). */
  readonly errors = computed<Record<Bound, string | null>>(() => {
    const p = this.parsed();
    const out: Record<Bound, string | null> = { min: null, max: null };
    for (const b of ["min", "max"] as const) {
      const r = p[b];
      if ("error" in r) out[b] = this.i18n.t(r.error, { value: r.text });
    }
    if ("value" in p.min && "value" in p.max) {
      if (p.min.value >= p.max.value) out.max = this.i18n.t("number.minLtMax");
      else if (p.max.value - p.min.value > MAX_SPAN) out.max = this.i18n.t("number.tooWide");
    }
    return out;
  });

  constructor() {
    const r = readReopen();
    const lo = r ? asInt(r.details["min"]) : null;
    const hi = r ? asInt(r.details["max"]) : null;
    if (lo !== null && hi !== null) {
      this.initial.min = lo;
      this.initial.max = hi;
      this.raw.set({ min: String(lo), max: String(hi) });
    }
  }

  setBound(which: Bound, raw: string): void {
    const before = this.raw()[which];
    if (before !== raw) this.drawn.clear();
    this.raw.update((r) => ({ ...r, [which]: raw }));
  }

  toggleRepetition(): void {
    this.withoutRepetition.update((v) => !v);
    this.drawn.clear();
  }

  async draw(): Promise<void> {
    if (this.rolling()) return;
    const errs = this.errors();
    const p = this.parsed();
    if (errs.min || errs.max || !("value" in p.min) || !("value" in p.max)) {
      const field = errs.min ? "min" : "max";
      this.host.nativeElement.querySelector<HTMLInputElement>(`#number-${field}`)?.focus();
      return;
    }
    const lo = p.min.value;
    const hi = p.max.value;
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
      this.history
        .add({
          tool: "number",
          title: `${lo} – ${hi}`,
          resume: String(v),
          details: { min: lo, max: hi, value: v },
        })
        .catch((e: unknown) =>
          this.toast.show(typeof e === "string" ? e : this.i18n.t("common.historyError"), "error"),
        );
      this.reveal(v, lo, hi);
    } catch (e) {
      this.toast.show(typeof e === "string" ? e : this.i18n.t("number.error"), "error");
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.rollTimer);
  }

  /** Fait défiler des nombres (effet visuel uniquement) puis fixe le résultat tiré par Rust. */
  private reveal(v: number, lo: number, hi: number): void {
    const finish = (): void => {
      clearInterval(this.rollTimer);
      this.shown.set(v);
      this.rolling.set(false);
      this.value.set(v);
      this.tail.update((t) => [v, ...t].slice(0, 5));
    };
    if (this.animationsOff()) {
      finish();
      return;
    }
    this.rolling.set(true);
    this.rollTimer = setInterval(() => this.shown.set(lo + Math.floor(Math.random() * (hi - lo + 1))), ROLL_TICK_MS);
    setTimeout(finish, ROLL_MS);
  }

  private drawFresh(lo: number, hi: number): Promise<number> {
    return this.numbers.draw(lo, hi).then((r) => r.value);
  }

  private animationsOff(): boolean {
    return (
      document.documentElement.dataset["animations"] === "off" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }
}
