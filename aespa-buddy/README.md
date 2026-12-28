# aespa Buddy

A pixel Karina, Giselle, Winter or Ningning who keeps you company while you code. She sings while you type and cheers when you save. Your work, and Claude Code's if you connect it, earns fans, gifts and photocards.

![The stage beside the editor in Black Mamba](resources/screenshots/stage.jpg)

## Install

Search for "aespa Buddy" in the Extensions view, get it from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-buddy), or:

```
code --install-extension AustinSenna.aespa-buddy
```

Then click the **LV** button in the status bar, or run **aespa Buddy: Show**. It needs VS Code 1.107 or later and works with any color theme.

## The stage

It is a view in the secondary side bar (the one on the right by default), so it never takes the Explorer's place: an era's backdrop with one member in front, in that era's outfit. She sings while you type, cheers when you save, commit or a task finishes cleanly, and dozes off after three minutes without any of those. Click her and she cheers with you. She grows with the space the view gives her. The buttons under her switch to another member, and each has her own emblem in the lights: a heart for Karina, a crescent moon for Giselle, a star for Winter and a butterfly for Ningning.

![The stage in six eras](resources/screenshots/stage-eras.jpg)

### Eras

There are twelve, from Black Mamba to KISS N TELL. The arrows beside the era's name step through them, and the name itself opens the list.

If you also have [aespa Themes](https://marketplace.visualstudio.com/items?itemName=AustinSenna.aespa-themes) and use one of its color themes, the stage shows that theme's era, and changing era on the stage changes the theme. Set `aespaBuddy.followTheme` to `false` to keep the two apart. aespa Themes is optional: without it, or with any other theme, the stage keeps an era of its own.

## Level and fans

What you do earns **streams**, and streams raise your level (LV). Three fans are there from the start, and each level brings two more, with no limit. They sway, bounce and jump along with her. When more have come than fit in the view, the count in the corner still has them all.

| What you do | Streams | At most |
| --- | --- | --- |
| A minute of coding (at least five different edits) | 2 | once a minute |
| Any other minute at the editor: reading, scrolling, switching files, debugging | 1 | once a minute |
| A save that writes changes | 1 | every 30 seconds |
| A command in a VS Code terminal | 1 | every 10 seconds |
| A task that finishes cleanly | 3 | once a minute |
| A git commit | 5 | once a minute |
| A prompt to [Claude Code](#claude-code) | 2 | every prompt |
| Claude Code working | 1 | every 30 seconds, for each session |

A minute counts as coding or as reading, not both, so a held key or a paste loop earns no more than reading does. A day earns at most 600. What you do in the editor counts in the focused window only. There are no streaks, and nothing is lost while you are away.

## Encore

A new level or a new photocard star starts an **encore**: for 15 minutes every stream counts double, and the extra ones do not use up the day's 600. Another level or star starts the 15 minutes over. A sign over the stage and the **LV** button show the minutes left, the lights sweep faster and the crowd keeps bouncing.

## Gifts

Click the LV bar to open the gifts and give one to the member on stage. It goes up to her, then to its place on her shelf. A fan letter can be sent as often as you like and joins her pile. The bouquet, cafe cup, cafe cake, slogan towel, mamba plush and rice wreath open at LV 2 to 6 and stay on her shelf, where an outline marks what is still to come. Each member has her own shelf. Giving uses up streams but never lowers your level.

## Photocards

Each member has three cards in every era, 144 in all. Work with her on stage in that era for 30, 120 and 300 minutes to earn them: matte, then foil, then holographic. Every minute of coding, reading or Claude Code working counts. They go to whichever era the stage shows. The **Cards** button opens the binder, which shows her best card in each era, her stars and how close the next one is.

## Claude Code

Run **aespa Buddy: Connect Claude Code** and your Claude Code sessions earn streams too, in VS Code or in any other terminal. She sings while one is working and you are not typing.

It shows what it will change and asks first. It copies a small script to `~/.claude/aespa-buddy/hook.py` and adds eight background hooks that run it to `~/.claude/settings.json`. Your other settings and hooks stay as they are, and a copy of the file is kept beside it as `settings.json.aespa-buddy-backup`. Claude never waits for the hooks.

- Each session is paid for once, however many windows are open. Set `aespaBuddy.claude.scope` to `workspace` to count only sessions in the window's own folders.
- It needs Python 3.8 or later as `python3` on your PATH, and Claude Code's usual `~/.claude` folder. The hook script is tested on macOS; other systems should work but are untested.
- It counts sessions started after you connect, and only while VS Code is open with aespa Buddy on. Work is paid when Claude next does something, for up to 10 minutes of silence.
- **aespa Buddy: Disconnect Claude Code** takes the hooks out again. Run it before you uninstall the extension, since uninstalling cannot. The script and its log stay in `~/.claude/aespa-buddy` for you to delete.

## What it watches

While `aespaBuddy.enabled` is on, even with the view hidden, it notices:

- **In the editor:** edits, saves, cursor moves, scrolling, switching files, and the debugger starting or stopping. Edits are compared in memory to tell typing from a held key, and are never saved.
- **In VS Code's terminals:** that a command started. It checks that the command is not empty and never keeps what it was. This needs shell integration, which VS Code turns on for the usual shells.
- **Tasks** that finish cleanly.
- **Git commits** in the open repositories, through VS Code's own Git extension. It keeps the last commit's hash so none is paid twice. Pulling exactly one commit looks the same as making one.
- **Claude Code, only once you connect it:** the log its hooks write, `~/.claude/aespa-buddy/events.jsonl`. Each line says that a session got a prompt, worked or stopped, with the time, the session's id and its folder. Prompts, code, tool names and output are never written. Until you connect, nothing in `~/.claude` is read.

Nothing is sent anywhere. Your progress is one small file in VS Code's storage for this extension. Turn it off and nothing listens to your editor or reads the log, though Claude Code goes on writing it until you disconnect. The view loads only files that ship with the extension, and draws nothing while its view is hidden.

## Commands

| Command | What it does |
| --- | --- |
| **aespa Buddy: Show** | Open the stage, turning it on if needed |
| **aespa Buddy: Toggle** | Turn aespa Buddy on or off |
| **aespa Buddy: Choose Era** | Pick an era from a list |
| **aespa Buddy: Next Era** / **Previous Era** | Step through the eras in release order |
| **aespa Buddy: Connect Claude Code** | Let your Claude Code sessions earn streams, after showing what it will change |
| **aespa Buddy: Disconnect Claude Code** | Take its hooks out of Claude Code's settings again |
| **aespa Buddy: Reset Progress** | Start your level, gifts and photocards over, after asking |

The era commands do what the buttons on the stage do, so they change the color theme while the stage follows it.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `aespaBuddy.enabled` | `true` | Show the stage and earn streams from what you do. While it is off, nothing listens to your editor. |
| `aespaBuddy.followTheme` | `true` | Keep the stage and an aespa Themes color theme on the same era. |
| `aespaBuddy.statusBar` | `true` | Show your level, and an encore's countdown, on a status bar button that opens the stage. |
| `aespaBuddy.claude.enabled` | `true` | Let Claude Code sessions earn streams. Does nothing until you connect Claude Code. |
| `aespaBuddy.claude.scope` | `all` | Which sessions count: `all` on this machine, or only those in this `workspace`. |

## Credits

Lettered in Pixelify Sans (OFL 1.1), which ships with the extension; see `THIRD_PARTY_NOTICES.md`. aespa and all related names and images are the property of SM Entertainment. This is a fan project with no affiliation.

## License

MIT. See `LICENSE`.
