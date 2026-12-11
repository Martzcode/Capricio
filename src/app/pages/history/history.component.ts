import { Component, computed, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { ConfirmDialogComponent } from "../../components/confirm-dialog/confirm-dialog.component";
import { DecisionSummary, HistoryService } from "../../services/history.service";
import { I18nService } from "../../services/i18n.service";
import { ToastService } from "../../services/toast.service";

/**
 * F6 — Historique (§5.3) : journal chrono local, suppression d'une entrée,
 * effacement complet (confirmés). Recherche/filtres : V2 (F12).
 */
@Component({
  selector: "app-history",
  imports: [RouterLink, ConfirmDialogComponent],
  templateUrl: "./history.component.html",
  styleUrl: "./history.component.css",
})
export class HistoryComponent {
  readonly history = inject(HistoryService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  readonly query = signal("");
  readonly toolFilter = signal("");
  readonly toolOptions = [
    { id: "coin", key: "tools.coin" },
    { id: "number", key: "tools.number" },
    { id: "draw", key: "tools.draw" },
    { id: "pros-cons", key: "tools.prosCons" },
  ];
  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const tool = this.toolFilter();
    return this.history
      .entries()
      .filter(
        (d) =>
          (tool === "" || d.toolId === tool) &&
          (q === "" || `${d.tool} ${d.title} ${d.result}`.toLowerCase().includes(q)),
      );
  });
  readonly pendingDelete = signal<number | null>(null);
  readonly showClearConfirm = signal(false);

  private readonly routes: Record<string, string> = {
    coin: "/coin",
    number: "/number",
    draw: "/draw",
    "pros-cons": "/pros-cons",
  };

  /** Rouvre la décision dans son outil, champs préremplis. */
  reopen(d: DecisionSummary): void {
    const route = this.routes[d.toolId];
    if (!route) return;
    void this.router.navigate([route], { state: { reopen: { title: d.title, details: d.details } } });
  }

  async loadMore(): Promise<void> {
    try {
      await this.history.loadMore();
    } catch {
      this.toast.show(this.i18n.t("history.loadError"), "error");
    }
  }

  async export(format: "json" | "txt"): Promise<void> {
    try {
      if (await this.history.export(format)) this.toast.show(this.i18n.t("history.exportDone"), "info");
    } catch {
      this.toast.show(this.i18n.t("history.exportError"), "error");
    }
  }

  askDelete(id: number): void {
    this.pendingDelete.set(id);
  }

  async confirmDelete(): Promise<void> {
    const id = this.pendingDelete();
    this.pendingDelete.set(null);
    if (id === null) return;
    try {
      await this.history.remove(id);
    } catch {
      this.toast.show(this.i18n.t("history.deleteError"), "error");
    }
  }

  async confirmClear(): Promise<void> {
    try {
      await this.history.clear();
    } catch {
      this.toast.show(this.i18n.t("history.clearError"), "error");
    }
    this.showClearConfirm.set(false);
  }
}
