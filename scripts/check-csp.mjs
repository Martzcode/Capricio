// Garde-fou : dans l'app empaquetée, Tauri ajoute un nonce au `style-src` de la CSP
// dès que le HTML contient un <style> (ex. CSS critique inliné par Angular).
// Un nonce rend 'unsafe-inline' inopérant : tous les styles de composants injectés
// par Angular à l'exécution sont alors bloqués (app sans style).
// Ce script échoue si la CSP compte sur 'unsafe-inline' pour style-src sans que
// `dangerousDisableAssetCspModification` protège style-src.
import { readFileSync } from "node:fs";

const configPath = new URL("../src-tauri/tauri.conf.json", import.meta.url);
const security = JSON.parse(readFileSync(configPath, "utf8")).app?.security ?? {};

const styleSrc = String(security.csp ?? "")
  .split(";")
  .map((directive) => directive.trim())
  .find((directive) => directive.startsWith("style-src"));

if (!styleSrc || !styleSrc.includes("'unsafe-inline'")) {
  console.log("CSP : style-src ne dépend pas de 'unsafe-inline', rien à vérifier.");
  process.exit(0);
}

const disabled = security.dangerousDisableAssetCspModification;
const protectedStyles = disabled === true || (Array.isArray(disabled) && disabled.includes("style-src"));

if (!protectedStyles) {
  console.error(
    "CSP : style-src s'appuie sur 'unsafe-inline' mais Tauri y injectera un nonce à la build, " +
      "ce qui bloque les styles des composants Angular dans l'app installée.\n" +
      'Ajouter "dangerousDisableAssetCspModification": ["style-src"] dans app.security de src-tauri/tauri.conf.json.',
  );
  process.exit(1);
}

console.log("CSP : style-src protégé contre l'injection de nonce de Tauri.");
