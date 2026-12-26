# aespa Themes

![aespa Themes](resources/banner.jpg)

Twelve VS Code themes, one per aespa era. Each era is a color theme plus a matching file icon theme, and one command switches both.

Want company while you code? [aespa Buddy](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-buddy) is a separate extension with a pixel Karina, Giselle, Winter or Ningning who sings beside your editor and can follow these eras.

## The eras

![All twelve eras](resources/screenshots/eras.jpg)

*Previews rendered from the theme files.*

| Era | Base | Colors |
| --- | --- | --- |
| Black Mamba | dark | deep violet night, electric violet, mint glow, rose gold |
| Next Level | dark | sand, teal, chrome |
| Savage | dark | steel navy, chrome ice, white |
| Girls | dark | charcoal, cyan, neon magenta |
| MY WORLD | light | varsity cream, navy, green, pink |
| Drama | dark | midnight navy, crimson, gold |
| Armageddon | dark | black, mint chrome, crop-circle green, hot pink |
| Whiplash | dark | black, white, chrome, ice |
| Dirty Work | dark | black, bling gold, chrome, safety orange |
| Rich Man | dark | cobalt navy, pick-lettering yellow, ice |
| LEMONADE | dark | lemon, lime, mint, bubblegum |
| KISS N TELL | light | pastel pink, lavender, baby blue, chocolate |

## Install

Get it from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-themes), search for "aespa Themes" in the Extensions view, or:

```
code --install-extension AustinSenna.aespa-themes
```

## Switching eras

Click the `æ` item in the status bar, or open the Command Palette and run one of:

| Command | What it does |
| --- | --- |
| **aespa: Choose Era** | Pick an era from a list |
| **aespa: Next Era** / **Previous Era** | Step through the eras in release order |
| **aespa: Random Era** | Jump to a different era at random |
| **aespa: Toggle File Icons** | Turn the era file and folder icons off or back on |

Switching era sets the color theme and the file icon theme together. The normal **Color Theme** and **File Icon Theme** pickers work too: pick an era in one and the other follows.

## File icons

![Era motifs](resources/screenshots/motifs.jpg)

Every era has its own file icon theme, colored from the same palette as its color theme.

- **Era motif.** Plain folders and unrecognized files carry the era's mark, shown above.
- **About 110 file types and 26 folder types** have their own drawn icon. Languages known by their letters (TS, JS, GO, C++) get a pixel-font label.
- **The workspace root** wears the `æ` mark in the era's accent color.

Prefer your own icons? Run **aespa: Toggle File Icons** or set `"aespa.fileIcons": false`. Eras then change colors only, and the file icon theme you had before comes back.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `aespa.fileIcons` | `true` | Use each era's file and folder icons. Turn off to keep your own file icon theme. |
| `aespa.syncIconTheme` | `true` | Keep the color theme and file icon theme on the same era. Turn off to mix and match. |
| `aespa.statusBar` | `true` | Show the current era in the status bar. |

## Credits

A few icon marks are adapted from Material Design Icons (Apache 2.0) and the `æ` mark is from Cormorant Garamond (OFL 1.1); see `THIRD_PARTY_NOTICES.md`. aespa and all related names and images are the property of SM Entertainment. This is a fan project with no affiliation.

## License

MIT. See `LICENSE`.
