import { Injectable, computed, effect, inject, signal } from "@angular/core";
import { SettingsService } from "./settings.service";

export type ThemeChoice = "light" | "dark" | "auto";
export type EffectiveTheme = "light" | "dark";

const SETTING_KEY = "theme";

function isChoice(v: string | null): v is ThemeChoice {
  return v === "light" || v === "dark" || v === "auto";
}

/** F7a — Thème clair/sombre + détection système (§5.4, §9.4). Persisté dans la table `settings` (cache localStorage). */
@Injectable({ providedIn: "root" })
export class ThemeService {
  private readonly settings = inject(SettingsService);
  readonly choice = signal<ThemeChoice>(this.readStored());
  private readonly systemQuery = window.matchMedia("(prefers-color-scheme: dark)");
  private readonly systemDark = signal(this.systemQuery.matches);
  readonly effective: ReturnType<typeof computed<EffectiveTheme>> = computed(() => {
    const c = this.choice();
    if (c !== "auto") return c;
    return this.systemDark() ? "dark" : "light";
  });

  constructor() {
    // Applique le thème effectif sur <html data-theme="..."> + bascule auto sur changement système.
    effect(() => {
      document.documentElement.dataset["theme"] = this.effective();
    });
    // Valeur chargée depuis la base après le démarrage.
    effect(() => {
      const stored = this.settings.get(SETTING_KEY);
      if (isChoice(stored)) this.choice.set(stored);
    });
    this.systemQuery.addEventListener("change", (e) => this.systemDark.set(e.matches));
  }

  set(choice: ThemeChoice): void {
    this.choice.set(choice);
    void this.settings.set(SETTING_KEY, choice);
  }

  /** Bascule manuel clair ↔ sombre (depuis "auto", part du thème effectif). */
  toggle(): void {
    this.set(this.effective() === "dark" ? "light" : "dark");
  }

  private readStored(): ThemeChoice {
    const v = this.settings.get(SETTING_KEY);
    return isChoice(v) ? v : "auto";
  }
}
