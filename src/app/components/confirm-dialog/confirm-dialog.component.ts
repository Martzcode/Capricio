import { Component, HostListener, inject, input, output } from "@angular/core";
import { FocusTrapDirective } from "../../directives/focus-trap.directive";
import { I18nService } from "../../services/i18n.service";

/** Dialogue de confirmation applicatif (remplace confirm() natif, dont le titre technique fuit dans la WebView). */
@Component({
  selector: "app-confirm-dialog",
  imports: [FocusTrapDirective],
  templateUrl: "./confirm-dialog.component.html",
  styleUrl: "./confirm-dialog.component.css",
})
export class ConfirmDialogComponent {
  readonly i18n = inject(I18nService);
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input("Supprimer");
  readonly cancelLabel = input("Annuler");
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  /** Un clic sur le fond (et lui seul) annule ; Échap couvre le clavier. */
  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.cancelled.emit();
  }

  @HostListener("document:keydown.escape")
  onEscape(): void {
    this.cancelled.emit();
  }
}
