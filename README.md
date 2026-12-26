# aespa-vscode

![aespa Themes](aespa-themes/resources/banner.jpg)

VS Code themes for aespa: twelve eras, each a color theme plus a matching file icon theme, with one command to switch both. An optional stage puts a pixel Karina, Giselle, Winter or Ningning beside your editor, singing while you code.

**[Get it on the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-themes)** [![Marketplace version](https://img.shields.io/visual-studio-marketplace/v/AustinSenna.aespa-themes?label=version)](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-themes)

Or install from the terminal:

```
code --install-extension AustinSenna.aespa-themes
```

Then click the `æ` item in the status bar, or run **aespa: Choose Era** from the Command Palette. See the [extension README](aespa-themes/README.md) for the commands, file icons and settings.

![All twelve eras](aespa-themes/resources/screenshots/eras.jpg)

![The stage beside the editor](aespa-themes/resources/screenshots/stage.jpg)

## Development

The extension lives in [`aespa-themes/`](aespa-themes/).

```
cd aespa-themes
npm install
npm test            # generates themes/ and icons/, then runs vitest
npm run bundle      # bundles the runtime to dist/extension.cjs
npx vsce package    # produces aespa-themes-<version>.vsix
npx tsx scripts/preview.ts   # mock-window previews in preview/
```

Era specs live in `aespa-themes/src/eras/`, the OKLCH derivation in `src/derive.ts`, the icon catalog in `src/icons/catalog.ts`. The build writes `themes/*.json`, `icons/<era>/`, and rewrites `contributes.themes` and `contributes.iconThemes` in `package.json`, so adding an era is one spec file plus one line in `src/eras/index.ts`.

The tests hold every era to contrast floors (WCAG AA and APCA), a chroma ceiling, and a minimum distance between syntax roles. Design notes are in [`docs/superpowers/specs/`](docs/superpowers/specs/).

aespa and all related names and images are the property of SM Entertainment. This is a fan project with no affiliation.
