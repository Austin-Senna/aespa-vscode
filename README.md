# aespa-vscode

![aespa Themes](aespa-themes/resources/banner.jpg)

Two VS Code extensions for aespa. Each works on its own, and together they stay on the same era.

## aespa Themes

Twelve eras, each a color theme plus a matching file icon theme, with one command to switch both.

**[Get it on the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-themes)** [![Marketplace version](https://img.shields.io/visual-studio-marketplace/v/AustinSenna.aespa-themes?label=version)](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-themes)

Or install from the terminal:

```
code --install-extension AustinSenna.aespa-themes
```

Then click the `æ` item in the status bar, or run **aespa: Choose Era** from the Command Palette. See the [extension README](aespa-themes/README.md) for the commands, file icons and settings.

![All twelve eras](aespa-themes/resources/screenshots/eras.jpg)

## aespa Buddy

A pixel Karina, Giselle, Winter or Ningning in the secondary side bar, who sings while you code. Coding, commits, terminal commands and, if you connect it, Claude Code earn fans, gifts and photocards. It works with any color theme; with aespa Themes installed, the stage follows the theme's era.

```
code --install-extension AustinSenna.aespa-buddy
```

Then click the **LV** button in the status bar, or run **aespa Buddy: Show**. See the [extension README](aespa-buddy/README.md) for how it grows, what it watches and its settings.

![The stage beside the editor](aespa-buddy/resources/screenshots/stage.jpg)

## Development

Each extension is its own npm package and builds without the other.

```
cd aespa-themes      # or aespa-buddy
npm install
npm test             # generates the themes and icons, or the sprites, then runs vitest
npm run check-types
npm run bundle       # bundles the runtime to dist/
npx vsce package     # produces <name>-<version>.vsix
```

### aespa Themes

Era specs live in `aespa-themes/src/eras/`, the OKLCH derivation in `src/derive.ts`, the icon catalog in `src/icons/catalog.ts`. The build writes `themes/*.json`, `icons/<era>/`, and rewrites `contributes.themes` and `contributes.iconThemes` in `package.json`, so adding an era is one spec file plus one line in `src/eras/index.ts`. `npx tsx scripts/preview.ts` draws mock-window previews in `preview/`.

The tests hold every era to contrast floors (WCAG AA and APCA), a chroma ceiling, and a minimum distance between syntax roles. Design notes are in [`docs/superpowers/specs/`](docs/superpowers/specs/).

### aespa Buddy

The rules (earning, levels, gifts, cards, moods, which era is on stage) are pure and live in `aespa-buddy/src/stage/`, the page in `src/stage/view/`, and the VS Code side in `src/extension/`. `scripts/stage-sprites.cjs` draws every sprite in `media/stage/`. `claude-hook/hook.py` is the script that connecting Claude Code installs.

It carries its own era data, so a new era also needs a row in `src/stage/eras.ts`, a backdrop in `backdrops.ts`, a mark in `motifs.ts` and a crew in the sprite script. The tests fail when one of those is missing.

aespa and all related names and images are the property of SM Entertainment. This is a fan project with no affiliation.
