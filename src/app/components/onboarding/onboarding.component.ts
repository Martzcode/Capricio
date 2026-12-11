import { Component, HostListener, inject, output, signal } from "@angular/core";
import { FocusTrapDirective } from "../../directives/focus-trap.directive";
import { I18nService } from "../../services/i18n.service";

/** Mini-parcours du premier lancement : 2 écrans, exemple prérempli proposé à la fin. */
@Component({
  selector: "app-onboarding",
  imports: [FocusTrapDirective],
  templateUrl: "./onboarding.component.html",
  styleUrl: "./onboarding.component.css",
})
export class OnboardingComponent {
  readonly i18n = inject(I18nService);
  readonly step = signal<0 | 1>(0);
  /** Parcours terminé ou passé : ne plus l'afficher. */
  readonly finished = output<void>();
  /** Terminer en ouvrant le tirage au sort avec un exemple. */
  readonly tryExample = output<void>();

  @HostListener("document:keydown.escape")
  onEscape(): void {
    this.finished.emit();
  }
}
