import { Injectable, signal } from "@angular/core";
import { invoke } from "@tauri-apps/api/core";

const PREFIX = "capricio.";
/** Réglages connus : migrés du localStorage vers la table `settings` au premier lancement. */
const KNOWN_KEYS = ["theme", "lang", "hideTutorial"];

/**
 * Réglages persistés dans SQLite (table `settings`, via IPC). Le localStorage
 * sert de cache synchrone au démarrage (pas de flash de thème/langue) et de
 * repli hors Tauri. Les valeurs du localStorage existantes sont migrées vers la base.
 */
@Injectable({ providedIn: "root" })
export class SettingsService {
  private readonly values = signal<Record<string, string>>({});

  /** Lecture réactive : valeur de la base, sinon cache local. */
  get(key: string): string | null {
    const v = this.values()[key];
    return v !== undefined ? v : this.readLocal(key);
  }

  async set(key: string, value: string): Promise<void> {
    this.values.update((all) => ({ ...all, [key]: value }));
    try {
      localStorage.setItem(PREFIX + key, value);
    } catch {
      /* stockage indisponible */
    }
    try {
      await invoke("set_setting", { key, value });
    } catch {
      /* hors Tauri : le cache local suffit */
    }
  }

  /** Charge la base au démarrage et migre le localStorage historique. */
  async load(): Promise<void> {
    let db: Record<string, string>;
    try {
      db = await invoke<Record<string, string>>("get_settings");
    } catch {
      return;
    }
    for (const key of KNOWN_KEYS) {
      const local = this.readLocal(key);
      if (db[key] === undefined && local !== null) {
        db[key] = local;
        void invoke("set_setting", { key, value: local }).catch(() => undefined);
      } else if (db[key] !== undefined) {
        try {
          localStorage.setItem(PREFIX + key, db[key]);
        } catch {
          /* ignore */
        }
      }
    }
    this.values.set(db);
  }

  private readLocal(key: string): string | null {
    try {
      return localStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  }
}
