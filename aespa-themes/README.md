# aespa Themes

![aespa Themes](resources/banner.jpg)

Twelve VS Code themes, one per aespa era, and a stage where the members keep you company while you code.

- **Themes.** Each era is a color theme plus a matching file icon theme, and one command switches both.
- **Stage.** An optional view beside your editor with a pixel Karina, Giselle, Winter or Ningning in the era's outfit. She sings while you type and cheers when you save. Coding earns fans, gifts and photocards. [More below](#stage).

![The stage beside the editor in Black Mamba](resources/screenshots/stage.jpg)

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
| **aespa: Show Stage** | Open the stage in the secondary side bar, turning it on if needed |
| **aespa: Toggle Stage** | Turn the stage on or off |
| **aespa: Reset Stage Progress** | Start your level, gifts and photocards over, after asking |

Switching era sets the color theme and the file icon theme together. The normal **Color Theme** and **File Icon Theme** pickers work too: pick an era in one and the other follows.

## File icons

![Era motifs](resources/screenshots/motifs.jpg)

Every era has its own file icon theme, colored from the same palette as its color theme.

- **Era motif.** Plain folders and unrecognized files carry the era's mark, shown above.
- **About 110 file types and 26 folder types** have their own drawn icon. Languages known by their letters (TS, JS, GO, C++) get a pixel-font label.
- **The workspace root** wears the `æ` mark in the era's accent color.

Prefer your own icons? Run **aespa: Toggle File Icons** or set `"aespa.fileIcons": false`. Eras then change colors only, and the file icon theme you had before comes back.

## Stage

An optional view in the secondary side bar (the one on the right by default), so it never takes the Explorer's place: the active era's backdrop with one member in front, in that era's outfit. She sings while you type, cheers when you save or a task finishes cleanly, and dozes off after three minutes without an edit. Click her and she cheers with you. She grows with the space the view gives her. The buttons under her switch to another member, and each has her own emblem in the lights: a heart for Karina, a crescent moon for Giselle, a star for Winter and a butterfly for Ningning. The arrows beside the era name step to the previous or next era, and the name itself opens the list of eras; the stage also follows the era when you change theme any other way.

![The stage in six eras](resources/screenshots/stage-eras.jpg)

Run **aespa: Show Stage** or set `"aespa.stage": true` to turn it on. It is off by default. Once it is on, the **LV** button in the status bar opens it.

### Level and fans

Coding earns **streams**, and streams raise your level (LV). Three fans are there from the start, and each level brings two more, with no limit. They sway, bounce and jump along with her. When more have come than fit in the view, the count in the corner still has them all.

| What you do | Streams |
| --- | --- |
| A minute of coding (at least five different edits) | 2 |
| A save or a clean task run, after three more minutes of coding | 5 |

A held key, a paste loop or mashing save earns nothing extra, and a day earns at most 360. Only the focused window earns. There are no streaks, and nothing is lost while you are away.

### Gifts

Click the LV bar to open the gifts and give one to the member on stage. It goes up to her, then to its place on her shelf. A fan letter can be sent as often as you like and joins her pile. The bouquet, cafe cup, cafe cake, slogan towel, mamba plush and rice wreath open at LV 2 to 6 and stay on her shelf, where an outline marks what is still to come. Each member has her own shelf. Giving uses up streams but never lowers your level.

### Photocards

Each member has three cards in every era, 144 in all. Code with her on stage in that era for 30, 120 and 300 minutes to earn them: matte, then foil, then holographic. With a theme that is not an era, the stage and its cards are Whiplash. The **Cards** button opens the binder, which shows her best card in each era, her stars and how close the next one is.

### What it watches

While the stage is on, it counts edits, saves and finished tasks on your machine, even when its view is hidden. Edits are compared in memory to tell typing from a held key, and are never saved or sent anywhere. Your progress is one small file in VS Code's storage for this extension. Turn the stage off and nothing listens to your editor. With the view hidden there is no page, so nothing is drawn. The stage loads only files that ship with the extension.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `aespa.fileIcons` | `true` | Use each era's file and folder icons. Turn off to keep your own file icon theme. |
| `aespa.syncIconTheme` | `true` | Keep the color theme and file icon theme on the same era. Turn off to mix and match. |
| `aespa.statusBar` | `true` | Show the current era in the status bar, and a level button that opens the stage while it is on. |
| `aespa.stage` | `false` | Show the stage in the secondary side bar and earn streams from coding. |

## Credits

A few icon marks are adapted from Material Design Icons (Apache 2.0) and the `æ` mark is from Cormorant Garamond (OFL 1.1). The stage is lettered in Pixelify Sans by Stefie Justprince (OFL 1.1), which ships with the extension; see `THIRD_PARTY_NOTICES.md`. aespa and all related names and images are the property of SM Entertainment. This is a fan project with no affiliation.

## License

MIT. See `LICENSE`.
