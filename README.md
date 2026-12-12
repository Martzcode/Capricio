<div align="center">

<img src="./assets/branding/banner.svg" alt="Capricio, offline decision helper" width="100%" />

# Capricio

**A fast, fully offline desktop decision helper: decide in one click, or weigh it properly.**

[![Tauri 2](https://img.shields.io/badge/Tauri-2.x-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![Rust](https://img.shields.io/badge/Rust-stable-000000?logo=rust&logoColor=white)](https://www.rust-lang.org)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![SQLite](https://img.shields.io/badge/SQLite-local-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](./LICENSE)
[![Latest release](https://img.shields.io/github/v/release/Martzcode/Capricio?label=release&color=0066ff)](https://github.com/Martzcode/Capricio/releases/latest)
[![CI](https://github.com/Martzcode/Capricio/actions/workflows/ci.yml/badge.svg)](https://github.com/Martzcode/Capricio/actions/workflows/ci.yml)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-6f42c1)](#-platforms)

[Why Capricio](#-why-capricio) ·
[Features](#-features) ·
[Download](#-download) ·
[Tech stack](#-tech-stack) ·
[Architecture](#-architecture) ·
[Getting started](#-getting-started) ·
[Roadmap](#-roadmap) ·
[Contributing](#-contributing)

</div>

---

## 🌐 What is Capricio?

**Capricio** is a native desktop app that helps you make decisions, from the trivial to the important, with **zero internet connection**. Flip a coin, pick a number, draw names from a list or spin a wheel in a single click; or lay out the pros and cons of a real choice, weight each argument and get a clear verdict.

Every result is computed locally by a Rust core, every decision is kept in a local history you can search, reopen and export, and nothing ever leaves your machine: no account, no ads, no telemetry and no network calls.

> **Project status:** stable and released continuously. Coin flip, random number, list draw, fortune wheel, weighted pros & cons, searchable history with export, four interface languages and light/dark themes are shipped on Windows, macOS and Linux. The decision matrix and templates are next. See the [roadmap](#-roadmap).

---

## 💡 Why Capricio?

| Problem                                                | Capricio's answer                                               |
| ------------------------------------------------------ | --------------------------------------------------------------- |
| "Random" web tools are slow, full of ads and track you | Native app, instant start, no ads, no network access at all     |
| Each kind of draw lives on a different website         | Coin, number, list draw and wheel in one place, a click away    |
| Hard choices end up as a mental tug-of-war             | Weighted pros & cons (1 to 10) with a verdict and key arguments |
| You forget what you decided, and why                   | Local history: search, filter, reopen, export to JSON or text   |
| Decision apps ask for an account and sync your data    | Local SQLite database, no account, data stays on your device    |

**Design goals**

- **Offline absolute.** Every feature works without a connection. The app makes no network calls at runtime.
- **Fast.** A result in under three clicks, a cold start under 1.5 s and a small installer.
- **Fair randomness.** Every draw is computed in Rust with a cryptographically secure generator seeded by the operating system; animations only stage the result.
- **Honest guidance.** The pros & cons verdict reflects the arguments you entered. It flags one-sided lists and never pretends to be the truth.
- **Accessible.** Full keyboard navigation, focus-trapped dialogs, visible focus and ARIA labels throughout.
- **Privacy first.** Local data only. No account, no analytics, no telemetry.

---

## ✨ Features

### Quick decisions

- [x] **Coin flip**: 3D coin with a realistic toss, edge, shadow and bounces; custom side labels; click the coin to flip; recent flips and streak counter ("3 in a row")
- [x] **Random number**: any range up to one billion values, optional "no repetition" mode for the session, the last five draws on screen
- [x] **Draw lots**: one option per line (up to 500), pick 1 or N winners, optionally remove drawn items from the list
- [x] **Fortune wheel**: 2 to 24 segments, animated spin, result drawn by the Rust core

### Thoughtful decisions

- [x] **Weighted pros & cons**: titled decision, up to 50 arguments per side, weights from 1 to 10, reorderable arguments
- [x] **Verdict**: "Rather for", "Rather against", "Balanced" (gap under 10 %) or "Undecided", with both scores, the gap and the strongest argument of each side
- [x] **Bias warning** when only one side has been filled in

### Across the app

- [x] **History**: every decision saved locally, with search, filter by tool, pagination, undo after deletion and one-click reopen in its tool
- [x] **Export** of the history to JSON or plain text
- [x] **Four languages**: French, English, Spanish and German, switchable at runtime
- [x] **Themes**: light, dark, or automatic (follows the system, live)
- [x] **Keyboard first**: Enter launches the draw, Ctrl + Enter draws from the list, Esc closes the open dialog or goes back home
- [x] **Welcome tour** on first launch, with an example to try
- [x] Custom title bar; window size and position remembered; settings stored in the local database
- [ ] Multi-criteria decision matrix, favourites and templates (next)

---

## 📥 Download

Installers for every platform are attached to each [GitHub release](https://github.com/Martzcode/Capricio/releases/latest):

| Platform                  | File                                     |
| ------------------------- | ---------------------------------------- |
| **Windows**               | `.exe` (NSIS installer)                  |
| **Windows (Store)**       | `.msix`, distributed via Microsoft Store |
| **macOS (Apple Silicon)** | `_aarch64.dmg`                           |
| **macOS (Intel)**         | `_x64.dmg`                               |
| **Debian / Ubuntu**       | `.deb`                                   |
| **Fedora / RHEL**         | `.rpm`                                   |

---

## 🧰 Tech stack

| Layer         | Technology                                      | Role                                                    |
| ------------- | ----------------------------------------------- | ------------------------------------------------------- |
| Desktop shell | **Tauri 2**                                     | Native window, typed IPC, capabilities, installers      |
| Core          | **Rust** (stable, edition 2024)                 | Draws, scoring, validation, storage, export             |
| Randomness    | **`rand`** (`rand::rng()`, OS-seeded CSPRNG)    | Unbiased coin, number, list and wheel draws             |
| Frontend      | **Angular 22** + TypeScript (strict)            | Standalone components, signals                          |
| Styling       | **CSS** + custom properties                     | Design tokens, instant light/dark theming               |
| i18n          | In-house dictionaries (FR / EN / ES / DE)       | Runtime language switching, localized errors from Rust  |
| Database      | **SQLite** via `rusqlite` (bundled)             | Decision history and settings, versioned schema         |
| Plugins       | `dialog`, `opener`, `window-state`              | Export save dialog, GitHub links only, window geometry  |
| Quality       | ESLint, Prettier, rustfmt, clippy, `cargo test` | Enforced in CI on every pull request and push to `main` |

---

## 🏗 Architecture

```mermaid
flowchart TB
    subgraph WebView["Angular 22 WebView"]
        UI["Pages<br/>coin · number · draw · wheel · pros/cons · history"]
        SVC["Services<br/>signals + typed invoke()"]
    end

    subgraph Bridge["Tauri 2 IPC"]
        CMD["#[tauri::command]"]
        ACL["Capabilities / ACL"]
    end

    subgraph Core["Rust core"]
        TOOLS["tools<br/>coin_flip · random_number · draw · pros_cons"]
        DB["db<br/>history · settings · migrations"]
        EXP["export<br/>JSON · text"]
    end

    subgraph Data["Local storage"]
        SQL[("capricio.db<br/>app data directory")]
    end

    UI --> SVC --> CMD
    CMD --> TOOLS
    CMD --> DB --> SQL
    CMD --> EXP
    ACL -.->|scopes| CMD
```

**One rule:** all decision logic lives in Rust. Angular renders the interface and stages the animations, but every draw, score and validation happens in the core, which keeps results fair and the logic unit-tested.

**Least privilege:** the window can only use the permissions it needs (window controls, a save dialog for exports, and links restricted to the project's GitHub). A strict Content Security Policy is enforced, and a CI check guarantees it can never silently strip the app's styles in packaged builds.

---

## 📁 Project structure

```text
Capricio/
├── .github/
│   ├── scripts/stamp-version.sh   # Writes the release version into the manifests
│   └── workflows/                 # ci.yml (checks) and release.yml (installers)
├── assets/branding/               # README banner
├── scripts/
│   ├── check-csp.mjs              # CI guard for the packaged CSP
│   └── pack-msix.ps1              # Microsoft Store MSIX packaging
├── src/                           # Angular application
│   ├── app/
│   │   ├── components/            # Title bar, onboarding, dialogs, toasts, tiles
│   │   ├── directives/            # Focus trap
│   │   ├── i18n/                  # fr, en, es, de dictionaries
│   │   ├── pages/                 # home, coin, number, draw, wheel, pros-cons, history
│   │   ├── services/              # IPC services, history, settings, theme, i18n
│   │   └── app.routes.ts
│   ├── assets/                    # Logo and Marcellus font (OFL)
│   └── styles.css                 # Design tokens and global styles
├── src-tauri/                     # Rust core + Tauri configuration
│   ├── src/
│   │   ├── tools/                 # coin_flip, random_number, draw, pros_cons
│   │   ├── db/                    # SQLite schema, history, settings
│   │   ├── export.rs
│   │   └── lib.rs                 # Tauri commands
│   ├── capabilities/              # Tauri v2 ACL
│   └── tauri.conf.json
├── CHANGELOG.md
├── package.json
└── README.md
```

---

## 🏁 Getting started

### Prerequisites

- **Node.js** LTS and npm
- **Rust** stable with Cargo
- **Tauri system dependencies:** see the [official prerequisites](https://tauri.app/start/prerequisites/)
  - Windows: WebView2 (bundled with Windows 10/11) and MSVC Build Tools
  - macOS: Xcode Command Line Tools
  - Linux: `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`, `patchelf`

### Install

```bash
git clone https://github.com/Martzcode/Capricio.git
cd Capricio
npm install
```

### Run the native desktop app

```bash
npm run tauri dev
```

This starts the Angular dev server on `http://localhost:1420` and opens the desktop window with hot reload.

### Run the Angular interface in a browser

```bash
npm run start
```

Useful for pure UI work. The Tauri bridge is not available in a plain browser, so draws, history and settings will not work in this mode.

### Build the installers

```bash
npm run tauri build
```

Installers are written to `src-tauri/target/release/bundle/`.

### Useful scripts

| Command                                     | Description                                    |
| ------------------------------------------- | ---------------------------------------------- |
| `npm run start`                             | Angular dev server on `http://localhost:1420`  |
| `npm run build`                             | Production Angular build                       |
| `npm run tauri dev`                         | Desktop app in development with hot reload     |
| `npm run tauri build`                       | Native installers                              |
| `npm run lint`                              | ESLint                                         |
| `npm run format` / `npm run format:check`   | Prettier                                       |
| `node scripts/check-csp.mjs`                | Verify the packaged CSP keeps component styles |
| `cargo fmt --check` (in `src-tauri/`)       | Rust formatting                                |
| `cargo clippy --all-targets -- -D warnings` | Rust lints                                     |
| `cargo test` (in `src-tauri/`)              | Rust unit tests (draws, scoring, storage)      |

### Releases

Every push to `main` produces a release, built on GitHub Actions for all platforms:

- version and tag: `YYYY.MM.XX`, with `XX` starting at `01` each month (for example `v2026.12.05`);
- the version is only committed, tagged and published when **every** platform build succeeds, so a failed run never consumes a number;
- release notes come from [`CHANGELOG.md`](./CHANGELOG.md), written by hand for each release;
- there is no `.msi`: WiX cannot encode a `2026.x.x` version, and the NSIS `.exe` already covers direct installs on Windows.

The `.msix` is meant for the **Microsoft Store only**. It is unsigned by default because Partner Center re-signs it on submission. Its identity and an optional signing certificate (for sideloading) can be provided as repository secrets:

| Secret                       | Purpose                                            |
| ---------------------------- | -------------------------------------------------- |
| `MS_STORE_IDENTITY_NAME`     | Package identity reserved in Partner Center        |
| `MS_STORE_PUBLISHER`         | Publisher (`CN=...`) reserved in Partner Center    |
| `MS_STORE_PUBLISHER_DISPLAY` | Publisher display name                             |
| `MSIX_SIGN_PFX_BASE64`       | Optional base64 PFX to sign the MSIX (sideloading) |
| `MSIX_SIGN_PASSWORD`         | Optional password of that PFX                      |

When they are unset, packaging falls back to the Martzcode Partner Center identity.

---

## 🖥 Platforms

| Platform    | Targets                                        |
| ----------- | ---------------------------------------------- |
| **Windows** | Windows 10/11 x64 (NSIS installer, MSIX Store) |
| **macOS**   | Apple Silicon and Intel (DMG)                  |
| **Linux**   | deb (Debian, Ubuntu), rpm (Fedora, RHEL)       |

---

## 🗺 Roadmap

| Milestone                 | Scope                                                                                     | Status  |
| ------------------------- | ----------------------------------------------------------------------------------------- | ------- |
| **V1: MVP**               | Coin flip, random number, list draw, pros & cons, local history                           | ✅ Done |
| **V2: Depth**             | Fortune wheel, 1 to 10 weights, advanced history and export, four languages               | ✅ Done |
| **V2: Next**              | Multi-criteria decision matrix (up to 8 options), favourites and templates                | 🚧 Next |
| **V3: Sharing & insight** | Export of a decision as PNG / PDF / text, decision timer, personal statistics             | Planned |
| **V4+: Beyond**           | Same-device multiplayer, deeper screen reader support, optional end-to-end encrypted sync | Backlog |

The detailed functional specification is maintained privately during development.

---

## 🔒 Privacy and offline guarantees

- No account, sign-up or cloud sync.
- No analytics, crash reporting or telemetry.
- No runtime network calls: the application is fully functional offline. The only external links open the project's GitHub page in your browser, on request.
- Decisions and settings stay in `capricio.db`, in the local application data directory.
- Any future sync will be **opt-in only** and end-to-end encrypted.

---

## 🤝 Contributing

Issues and pull requests are welcome. Before opening a pull request:

- keep decision logic in Rust and cover it with unit tests (draws and scoring must stay fully tested);
- run `npm run lint`, `npm run format:check`, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test`;
- add user-facing strings to the four dictionaries in `src/app/i18n/`;
- keep the interface sober, keyboard-friendly and fully offline.

If Capricio is useful to you, **star the repository**; it helps the project reach other people.

---

## 📄 License

[GPL-3.0](./LICENSE) © 2026 Martzcode

The Marcellus font is distributed under the [SIL Open Font License](./src/assets/fonts/OFL-Marcellus.txt).

<div align="center">

**Built for people who would rather decide than dither.**

</div>
