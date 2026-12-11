import { Injectable, inject } from "@angular/core";
import { invoke } from "@tauri-apps/api/core";
import { I18nService } from "./i18n.service";

export interface ProsConsArg {
  label: string;
  /** Poids de 1 (faible) à 10 (déterminant). */
  weight: number;
}

export interface ProsConsEvaluation {
  scorePour: number;
  scoreContre: number;
  ecartPct: number;
  verdict: string;
  topPour: string | null;
  topContre: string | null;
  verdictKey: "for" | "against" | "balanced" | "undecided";
}

/** F5 — Appel IPC `pros_cons_evaluate` (poids 1/2/3 côté Rust, échelle fine en V2). */
@Injectable({ providedIn: "root" })
export class ProsConsService {
  private readonly i18n = inject(I18nService);

  evaluate(title: string, pros: ProsConsArg[], cons: ProsConsArg[]): Promise<ProsConsEvaluation> {
    return invoke<ProsConsEvaluation>("pros_cons_evaluate", {
      title,
      pros,
      cons,
      lang: this.i18n.lang(),
    });
  }
}
