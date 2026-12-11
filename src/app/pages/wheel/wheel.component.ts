import { Component, OnDestroy, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { DrawService } from "../../services/draw.service";
import { HistoryService } from "../../services/history.service";
import { I18nService } from "../../services/i18n.service";
import { asStringArray, readReopen } from "../../services/reopen";
import { ToastService } from "../../services/toast.service";

const MIN_SEGMENTS = 2;
const MAX_SEGMENTS = 24;
const SPIN_MS = 4200;
const EXTRA_TURNS = 5;
const CENTER = 100;
const RADIUS = 96;

interface Segment {
  path: string;
  label: string;
  labelTransform: string;
  tone: "strong" | "soft" | "mid";
}

function point(angleDeg: number): string {
  const a = (angleDeg * Math.PI) / 180;
  return `${(CENTER + RADIUS * Math.sin(a)).toFixed(3)} ${(CENTER - RADIUS * Math.cos(a)).toFixed(3)}`;
}

/**
 * F8 — Roue de la fortune : un segment par ligne, tirage uniforme fait par
 * Rust (`draw_lots`), la roue ne fait que mettre en scène le résultat.
 */
@Component({
  selector: "app-wheel",
  imports: [RouterLink],
  templateUrl: "./wheel.component.html",
  styleUrl: "./wheel.component.css",
})
export class WheelComponent implements OnDestroy {
  private readonly draws = inject(DrawService);
  private readonly history = inject(HistoryService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly rawText = signal("");
  readonly rotation = signal(0);
  readonly spinning = signal(false);
  readonly winner = signal<string | null>(null);
  readonly spinMs = signal(SPIN_MS);

  readonly options = computed(() =>
    this.rawText()
      .split("\n")
      .map((o) => o.trim())
      .filter((o) => o.length > 0),
  );

  readonly segments = computed<Segment[]>(() => {
    const opts = this.options();
    const n = opts.length;
    if (n < MIN_SEGMENTS) return [];
    const step = 360 / n;
    return opts.map((label, i) => {
      const a0 = i * step;
      const a1 = (i + 1) * step;
      const mid = a0 + step / 2;
      const tone = n % 2 === 1 && i === n - 1 ? "mid" : i % 2 === 0 ? "strong" : "soft";
      return {
        path: `M ${CENTER} ${CENTER} L ${point(a0)} A ${RADIUS} ${RADIUS} 0 0 1 ${point(a1)} Z`,
        label: label.length > 16 ? `${label.slice(0, 15)}…` : label,
        labelTransform: `rotate(${(mid - 90).toFixed(3)} ${CENTER} ${CENTER})`,
        tone,
      };
    });
  });

  readonly fontSize = computed(() => (this.options().length <= 8 ? 9 : 6));

  constructor() {
    const r = readReopen();
    const options = r ? asStringArray(r.details["options"]) : [];
    if (options.length > 0) this.rawText.set(options.join("\n"));
  }

  setText(value: string): void {
    this.rawText.set(value);
    this.winner.set(null);
  }

  async spin(): Promise<void> {
    if (this.spinning()) return;
    const options = this.options();
    if (options.length < MIN_SEGMENTS) {
      this.toast.show(this.i18n.t("wheel.min"), "error");
      return;
    }
    if (options.length > MAX_SEGMENTS) {
      this.toast.show(this.i18n.t("wheel.max", { max: MAX_SEGMENTS }), "error");
      return;
    }
    this.spinning.set(true);
    this.winner.set(null);
    try {
      const res = await this.draws.draw(options, 1, false);
      const won = res.winners[0];
      const index = Math.max(0, options.indexOf(won));
      const step = 360 / options.length;
      const jitter = (Math.random() - 0.5) * step * 0.7;
      const current = this.rotation();
      const base = current - (((current % 360) + 360) % 360);
      const target = base + 360 * EXTRA_TURNS + (360 - (index + 0.5) * step) + jitter;
      const ms = this.animationsOff() ? 0 : SPIN_MS;
      this.spinMs.set(ms);
      this.rotation.set(target);
      this.timer = setTimeout(() => {
        this.winner.set(won);
        this.spinning.set(false);
        this.history
          .add({
            tool: "wheel",
            title: "",
            resume: won,
            details: { options, winner: won },
          })
          .catch((e: unknown) =>
            this.toast.show(typeof e === "string" ? e : this.i18n.t("common.historyError"), "error"),
          );
      }, ms);
    } catch (e) {
      this.spinning.set(false);
      this.toast.show(typeof e === "string" ? e : this.i18n.t("wheel.error"), "error");
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  private animationsOff(): boolean {
    return (
      document.documentElement.dataset["animations"] === "off" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }
}
