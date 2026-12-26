# Change Log

## [0.2.0] - 2026-12-26

- Requires VS Code 1.107 or later (was 1.80), for the secondary side bar.
- New, off by default: the stage, a view in the secondary side bar (on the right by default, so the Explorer stays where it is) with the active era's backdrop and one member in that era's outfit, who sings while you type, cheers on a save or a clean task run, and falls asleep when you stop. Pick the member with the buttons under her, and change era from the arrows beside its name. Click her and she cheers. She scales with the view, under stage lights and her own emblem. Turn it on with **aespa: Toggle Stage** or `aespa.stage`.
- The stage grows as you code:
  - Coding minutes, saves and clean task runs earn streams, which raise a level (LV) shown under the member picker and on a status bar button that opens the stage. Each level brings two more fans with lightsticks, without limit, and the crowd follows her mood.
  - Spend streams on seven gifts, which go up to her and then to her shelf. Each member keeps her own shelf, and fan letters pile up.
  - Collect 144 photocards, three per member per era, by coding with her on stage. They come in matte, foil and holographic, and the **Cards** button opens the binder, with a bar towards each next star.
  - While the stage is on, this counts even with its view hidden, in the focused window only. While it is off, nothing listens to your editor. **aespa: Reset Stage Progress** starts it over.
- Six eras now take their page, accents and status bar from the aespa fansite's era colors. Syntax colors are unchanged apart from three Armageddon tones nudged to stay distinct from plain text.
  - Black Mamba: a deeper violet page, an electric violet status bar and a mint second accent.
  - Savage: a steel-navy page and status bar in place of teal and sky blue.
  - Girls: a charcoal page in place of plum, and the status bar back at full neon magenta.
  - MY WORLD: a cream page with navy accents and a navy status bar in place of slime green and hot pink.
  - Drama: a midnight-navy page with a bright crimson status bar in place of crimson-black and oxblood.
  - Armageddon: a pale mint-chrome status bar and accents in place of crop-circle green.
- Next Level, Whiplash, Dirty Work, Rich Man, LEMONADE and KISS N TELL keep their palettes.
- Fixed: with no folder open, hovering a status bar item could make its text unreadable (same color as the bar in Next Level, Whiplash and LEMONADE, white on cream in MY WORLD). The empty-window status bar now uses the era's status bar color in every era.
- Fixed: Savage and Armageddon's two accents were too close to tell the primary cursor from secondary cursors, or the first two Git graph lanes, apart. Savage's second accent is a deeper steel blue and Armageddon's is mint.

## [0.1.3] - 2026-12-02

- New setting `aespa.fileIcons` and command **aespa: Toggle File Icons**, for people who want the colors without the custom file and folder icons. With it off, eras change colors only and the file icon theme you had before comes back.
- Removed the **Match Icon Theme to Color Theme** command. Switching era already does this.
- Fixed: the README banner did not load on the Marketplace page. The packager built image links from the repository root and skipped the `aespa-themes/` folder; the image base URL is now set explicitly.
- README rewritten around what you do with the extension: a preview of all twelve eras, how to switch, the file icons and the two settings. The sections on how the colors are built and on overriding colors are gone.

## [0.1.2] - 2026-12-02

- Drama, LEMONADE and Whiplash are retuned. Drama and LEMONADE drop from syntax chroma up to 0.24 to 0.13 or under, with a darker oxblood status bar for Drama and a sherbet-lemon one for LEMONADE in place of full crimson and neon yellow. Whiplash keeps its black and silver chrome but its syntax now spans steel blue, sky, mint and lavender with one warm silver, instead of five neighbouring blues.
- Every era now stays under a chroma ceiling (0.14 for syntax, 0.15 for the UI accents), and a test enforces it. Girls, Rich Man, MY WORLD and KISS N TELL come down to fit; Girls' status bar drops from `#ff2bd6` to `#d94ab8`.
- Syntax roles are now a minimum perceptual distance apart in every era, so a function, a variable, a string and a type never land on near-identical colors. Savage, Armageddon, Next Level, Dirty Work and Rich Man had pairs that were hard to tell apart; all twelve eras were nudged by the smallest amount that clears the floor.
- Redrawn era motifs on the plain file and folder, each now an object from the era: a staircase for Next Level (was chevrons), claw marks for Savage (was a broken ring), a glitched pixel heart for Girls (was bars), a chili pepper for MY WORLD (was a lollipop), a clapperboard for Drama (was antlers), a crop circle for Armageddon (was a starburst) and a guitar pick for Rich Man (was a snowflake).
- New extension icon and a photo banner at the top of the README.

## [0.1.1] - 2026-10-07

- Hand-tuned palettes for all twelve eras. Backgrounds carry the era tint at up to 3x the old chroma, and syntax chroma goes up to 0.20 for vivid eras, so the eras no longer collapse into the same pastel-on-grey look.
- The status bar is filled with each era's signature color (`brand`), with text and the remote chip picked for contrast and tested at 4.5:1.
- Whiplash keeps its black-and-white page and gets icy syntax: steel blue, glacier, frost lavender and ice teal. It was pure greyscale before.
- LEMONADE is now dark: a black page with neon lemon and lime, mint and bubblegum on the side. Drama's page is crimson-black with crimson as the primary accent and gold second.
- Rich Man is now dark, after the album's guitar pick: a cobalt-navy page, yellow keywords and accent, and a cobalt status bar with yellow text.
- Dirty Work follows the album covers: a neutral black page, gold keywords and accent, chrome silver strings and types, and a rust-brown status bar with gold text.
- Armageddon follows the album covers: a black page, crop-circle green status bar and keywords, chrome silver strings and functions, hot pink declarations, and electric-blue numbers.
- Terminal magenta and cyan now actually look magenta and cyan. They used to be the keyword and type colors, so Armageddon's magenta was green and Girls' cyan was violet.
- Savage follows the teaser art: a teal-blue page, chrome-ice syntax, and a sky-blue status bar. The old neon purple and acid green are gone.
- MY WORLD is now light: a near-white page, a slime-green status bar after the 3D logo, hot pink accents, and green, pink, sky and lavender syntax.
- Black Mamba follows the dreamscape photos: a deep dusk-violet page, a violet status bar, orchid-pink keywords, fairy-light gold strings and rose-gold numbers.
- KISS N TELL follows the covers: a pink-white page, a candy-pink status bar with chocolate-brown text after the fur, rose-pink accents, and lavender, baby blue and caramel syntax. The indigo is gone.
- LEMONADE and KISS N TELL no longer share an accent.
- Fixed: `aespa: Choose Era`, Next, Previous, Random and the icon sync wrote the theme's label into `workbench.colorTheme`, but VS Code matches that setting by the contributed id, so the background never changed and the default theme showed. They now write the id, accept either form when reading, and rewrite a leftover label to the id on startup.
- Theme sync works both ways: picking an era's icon theme now switches the color theme too.
- The icon generator sources in `src/icons/` were being ignored by git (`icons/` matched them). The ignore rule is now `/icons/`.

## [0.1.0] - 2026-10-06

- Twelve color themes, one per era: Black Mamba, Next Level, Savage, Girls, MY WORLD, Drama, Armageddon, Whiplash, Dirty Work, Rich Man, LEMONADE, KISS N TELL. Dark base for nine, light base for Rich Man, LEMONADE and KISS N TELL.
- Palettes derived in OKLCH from a per-era spec so every accent shares one lightness and chroma band, with WCAG and APCA contrast checks in the test suite.
- Twelve matching file icon themes: each era's motif on plain files and folders, the æ ligature on the root folder, chrome/candy/grunge finishes, and about 110 drawn file marks and 26 folder marks in the era's colors.
- Commands `aespa: Choose Era`, `Next Era`, `Previous Era`, `Random Era` and `Match Icon Theme to Color Theme`, a status bar era indicator, and automatic icon sync when the color theme changes to an era (`aespa.syncIconTheme`).
- Full workbench coverage including the 2026 Modern UI keys, TextMate rules for JS/TS, Python, CSS, HTML, JSON, Markdown, diff and regex, and semantic token colors.
