# Change Log

## [0.1.0] - 2026-12-26

First release. Needs VS Code 1.107 or later, for the secondary side bar.

- The stage: a view in the secondary side bar (on the right by default, so the Explorer stays where it is) with an era's backdrop and one member in that era's outfit, who sings while you type, cheers on a save, a commit or a clean task run, and falls asleep when you stop. Pick the member with the buttons under her. Click her and she cheers. She scales with the view, under stage lights and her own emblem.
- Twelve eras, from the arrows beside the era's name or the list behind it. It works with any color theme. With aespa Themes installed it follows the color theme's era and changes it too, unless you turn `aespaBuddy.followTheme` off.
- What you do earns streams: minutes of coding and of reading, saves, terminal commands, clean task runs and commits, each with a short rest so repeating it earns nothing extra, up to 600 a day. Streams raise a level (LV) shown under the member picker and on a status bar button that opens the stage. Each level brings two more fans with lightsticks, without limit, and the crowd follows her mood.
- Spend streams on seven gifts, which go up to her and then to her shelf. Each member keeps her own shelf, and fan letters pile up.
- Collect 144 photocards, three per member per era, by working with her on stage. They come in matte, foil and holographic, and the **Cards** button opens the binder, with a bar towards each next star.
- A new level or photocard star starts a 15 minute encore: streams count double, the lights sweep faster, the crowd keeps bouncing, and the status bar button counts it down.
- It can see Claude Code. **aespa Buddy: Connect Claude Code** adds hooks to Claude Code's settings, after showing what it will change, so prompts and working sessions earn streams and she sings while Claude works. **aespa Buddy: Disconnect Claude Code** takes them out. Needs Python 3.8 or later.
- Everything stays on your machine. Set `aespaBuddy.enabled` to `false` and nothing listens to your editor. **aespa Buddy: Reset Progress** starts you over.
