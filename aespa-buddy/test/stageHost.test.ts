import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { ExtensionContext } from "vscode";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openStageStore } from "../src/extension/stageStore.js";
import { HOOK_COMMAND, hookState } from "../src/stage/claudeHooks.js";
import { ENCORE_MS } from "../src/stage/membership.js";

/** The little of VS Code the stage touches, with every event under the test's control. */
const editor = vi.hoisted(() => {
  type Listener = (value: unknown) => unknown;
  class Emitter {
    readonly listeners = new Set<Listener>();
    readonly event = (listener: Listener) => {
      this.listeners.add(listener);
      return { dispose: () => this.listeners.delete(listener) };
    };
    fire(value?: unknown) {
      for (const listener of [...this.listeners]) {
        listener(value);
      }
    }
    dispose() {
      this.listeners.clear();
    }
  }
  const make = () => ({
    settings: {} as Record<string, unknown>,
    edits: new Emitter(),
    selections: new Emitter(),
    scrolls: new Emitter(),
    editors: new Emitter(),
    debugStarts: new Emitter(),
    debugStops: new Emitter(),
    beforeSaves: new Emitter(),
    saves: new Emitter(),
    commandStarts: new Emitter(),
    tasks: new Emitter(),
    taskStarts: new Emitter(),
    taskProcesses: new Emitter(),
    taskEnds: new Emitter(),
    configuration: new Emitter(),
    windowState: new Emitter(),
    window: { focused: true },
    commands: new Map<string, () => unknown>(),
    provider: undefined as { resolveWebviewView(view: unknown): void } | undefined,
    answer: undefined as string | undefined,
    /** What the last question said, and every other message shown. */
    question: undefined as { modal: boolean; detail: string } | undefined,
    messages: [] as string[],
    folders: [] as { uri: { fsPath: string } }[],
    git: undefined as { activate(): Promise<unknown> } | undefined,
    hasThemes: false,
    extensions: new Emitter(),
    /** Every command run, and what is picked from the next list by its position. */
    ran: [] as string[],
    pick: undefined as number | undefined,
    button: { text: "", tooltip: "", shown: false, command: "" },
  });
  return { Emitter, make, now: make() };
});

vi.mock("vscode", () => ({
  EventEmitter: editor.Emitter,
  Disposable: { from: (...all: { dispose(): void }[]) => ({ dispose: () => all.forEach((one) => one.dispose()) }) },
  Uri: { joinPath: (base: { fsPath: string }, ...parts: string[]) => ({ fsPath: [base.fsPath, ...parts].join("/") }) },
  ConfigurationTarget: { Global: 1 },
  workspace: {
    getConfiguration: () => ({
      get: (key: string, fallback?: unknown) => editor.now.settings[key] ?? fallback,
      update: async (key: string, value: unknown) => {
        editor.now.settings[key] = value;
        editor.now.configuration.fire({ affectsConfiguration: (asked: string) => key === asked || key.startsWith(`${asked}.`) });
      },
    }),
    onDidChangeConfiguration: (listener: never) => editor.now.configuration.event(listener),
    onDidChangeTextDocument: (listener: never) => editor.now.edits.event(listener),
    onWillSaveTextDocument: (listener: never) => editor.now.beforeSaves.event(listener),
    onDidSaveTextDocument: (listener: never) => editor.now.saves.event(listener),
    get workspaceFolders() {
      return editor.now.folders;
    },
  },
  debug: {
    onDidStartDebugSession: (listener: never) => editor.now.debugStarts.event(listener),
    onDidTerminateDebugSession: (listener: never) => editor.now.debugStops.event(listener),
  },
  extensions: {
    getExtension: (id: string) => (id === "vscode.git" ? editor.now.git : id === "AustinSenna.aespa-themes" && editor.now.hasThemes ? {} : undefined),
    onDidChange: (listener: never) => editor.now.extensions.event(listener),
  },
  StatusBarAlignment: { Right: 2 },
  tasks: {
    onDidStartTask: (listener: never) => editor.now.taskStarts.event(listener),
    onDidStartTaskProcess: (listener: never) => editor.now.taskProcesses.event(listener),
    onDidEndTaskProcess: (listener: never) => editor.now.tasks.event(listener),
    onDidEndTask: (listener: never) => editor.now.taskEnds.event(listener),
  },
  window: {
    get state() {
      return editor.now.window;
    },
    onDidChangeWindowState: (listener: never) => editor.now.windowState.event(listener),
    onDidChangeTextEditorSelection: (listener: never) => editor.now.selections.event(listener),
    onDidChangeTextEditorVisibleRanges: (listener: never) => editor.now.scrolls.event(listener),
    onDidChangeActiveTextEditor: (listener: never) => editor.now.editors.event(listener),
    onDidStartTerminalShellExecution: (listener: never) => editor.now.commandStarts.event(listener),
    registerWebviewViewProvider: (_id: string, provider: never) => {
      editor.now.provider = provider;
      return { dispose() {} };
    },
    showWarningMessage: async (_message: string, options: { modal: boolean; detail: string }) => {
      editor.now.question = options;
      return editor.now.answer;
    },
    showQuickPick: async (items: unknown[]) => (editor.now.pick === undefined ? undefined : items[editor.now.pick]),
    createStatusBarItem: () => Object.assign(editor.now.button, { show: () => (editor.now.button.shown = true), hide: () => (editor.now.button.shown = false), dispose() {} }),
    showErrorMessage: async (message: string) => void editor.now.messages.push(message),
    showInformationMessage: async (message: string) => void editor.now.messages.push(message),
  },
  commands: {
    registerCommand: (id: string, run: () => unknown) => {
      editor.now.commands.set(id, run);
      return { dispose() {} };
    },
    executeCommand: async (id: string) => void editor.now.ran.push(id),
  },
}));

const { registerStage } = await import("../src/extension/stage.js");
const { activate } = await import("../src/extension/extension.js");

const NOON = new Date(2026, 5, 10, 12).getTime();
const ROOT = resolve(import.meta.dirname, "..");
const EDITOR_EVENTS = ["edits", "selections", "scrolls", "editors", "debugStarts", "debugStops", "beforeSaves", "saves", "commandStarts", "tasks", "taskStarts", "taskProcesses", "taskEnds", "windowState"] as const;

describe("the stage in VS Code", () => {
  let folder: string;
  /** globalState, which every window shares. */
  let state: Map<string, unknown>;
  let subscriptions: { dispose(): void }[];

  const contextWith = (settings: Record<string, unknown>) => {
    editor.now.settings = settings;
    return {
      subscriptions,
      extensionUri: { fsPath: ROOT },
      globalStorageUri: { fsPath: folder },
      globalState: { get: (key: string, fallback?: unknown) => state.get(key) ?? fallback, update: async (key: string, value: unknown) => void state.set(key, value) },
    } as unknown as ExtensionContext;
  };
  const start = (settings: Record<string, unknown>) => registerStage(contextWith(settings));
  const set = (settings: Record<string, unknown>) => {
    Object.assign(editor.now.settings, settings);
    editor.now.configuration.fire({ affectsConfiguration: (key: string) => Object.keys(settings).some((name) => name === key || name.startsWith(`${key}.`)) });
  };
  const type = (texts: readonly string[], scheme = "file") => texts.forEach((text) => editor.now.edits.fire({ document: { uri: { scheme } }, contentChanges: [{ text }] }));
  /** Type enough for a coding minute, in the next clock minute. */
  const codeMinute = (scheme?: string) => {
    vi.advanceTimersByTime(60_000);
    type(["a", "b", "c", "d", "e"], scheme);
  };
  const save = (isDirty = true, scheme = "file") => {
    const document = { uri: { scheme, toString: () => `${scheme}:/a.ts` }, isDirty };
    editor.now.beforeSaves.fire({ document });
    editor.now.saves.fire(document);
  };
  /** A command starts in the terminal with this process. The id comes back at once here; in the editor it is a promise. */
  const run = (value: string, pid = 1) => editor.now.commandStarts.fire({ execution: { commandLine: { value } }, terminal: { processId: { then: (use: (pid: number) => void) => use(pid) } } });
  const saved = () => JSON.parse(readFileSync(join(folder, "membership.json"), "utf8"));
  const listening = () => EDITOR_EVENTS.map((event) => editor.now[event].listeners.size);

  /** Show the view, and collect what is posted to its page. */
  const showView = () => {
    const posted: { type: string; activity?: string; working?: boolean; scene?: { crew: string }; membership?: { spent: number } }[] = [];
    const messages = new editor.Emitter();
    const visibility = new editor.Emitter();
    const view = {
      visible: true,
      onDidChangeVisibility: visibility.event,
      onDidDispose: () => ({ dispose() {} }),
      webview: { options: {}, html: "", cspSource: "x:", asWebviewUri: (uri: { fsPath: string }) => uri.fsPath, onDidReceiveMessage: messages.event, postMessage: (message: never) => posted.push(message) },
    };
    editor.now.provider!.resolveWebviewView(view);
    const hide = () => {
      view.visible = false;
      visibility.fire();
    };
    return { view, posted, send: (message: unknown) => messages.fire(message), hide };
  };

  beforeEach(() => {
    vi.useFakeTimers({ now: NOON });
    folder = mkdtempSync(join(tmpdir(), "aespa-host-"));
    state = new Map();
    subscriptions = [];
    editor.now = editor.make();
    // Never the real ~/.claude.
    vi.stubEnv("HOME", join(folder, "home"));
  });
  afterEach(() => {
    subscriptions.forEach((one) => one.dispose());
    vi.unstubAllEnvs();
    vi.useRealTimers();
    rmSync(folder, { recursive: true });
  });

  it("lets the page read its script, sprites and font, and nothing else", () => {
    start({ "aespaBuddy.enabled": true });
    const { view } = showView();
    const { localResourceRoots } = view.webview.options as { localResourceRoots: { fsPath: string }[] };
    expect(localResourceRoots.map((root) => root.fsPath.split("/").slice(-2).join("/"))).toEqual([expect.stringMatching(/dist$/), "media/stage", "media/fonts"]);
    expect(view.webview.html).toMatch(/url\("[^"]*media\/fonts\/PixelifySans\.ttf"\)/);
  });

  it("listens to the editor only while the setting is on", () => {
    const stage = start({ "aespaBuddy.enabled": false });
    const nothing = EDITOR_EVENTS.map(() => 0);
    expect(listening()).toEqual(nothing);
    expect(stage.level()).toBeUndefined();
    set({ "aespaBuddy.enabled": true });
    expect(listening().every((listeners) => listeners > 0)).toBe(true);
    expect(stage.level()).toBe(1);
    set({ "aespaBuddy.enabled": false });
    expect(listening()).toEqual(nothing);
    expect(stage.level()).toBeUndefined();
  });

  it("is on without any setting, and turns off and on again by command", async () => {
    const stage = start({});
    expect(stage.level()).toBe(1);
    await editor.now.commands.get("aespaBuddy.toggle")!();
    expect(stage.level()).toBeUndefined();
    expect(listening()).toEqual(EDITOR_EVENTS.map(() => 0));
    await editor.now.commands.get("aespaBuddy.show")!();
    expect(stage.level()).toBe(1);
    expect(editor.now.ran).toEqual(["aespaBuddy.stage.focus"]);
  });

  it("puts the level on a status bar button, unless that or the stage is off", async () => {
    activate(contextWith({}));
    const { button } = editor.now;
    expect(button).toMatchObject({ text: "$(sparkle) LV 1", shown: true, command: "aespaBuddy.show", tooltip: "Show the stage" });
    openStageStore(join(folder, "membership.json")).update((membership) => ({ ...membership, earned: 30, encoreUntil: NOON + ENCORE_MS }));
    vi.advanceTimersByTime(60_000);
    expect(button.text).toBe("$(sparkle) LV 2 $(flame) 14m");
    set({ "aespaBuddy.statusBar": false });
    expect(button.shown).toBe(false);
    set({ "aespaBuddy.statusBar": true });
    expect(button.shown).toBe(true);
    set({ "aespaBuddy.enabled": false });
    expect(button.shown).toBe(false);
  });

  describe("changing era", () => {
    const shown = (posted: { type: string; scene?: { crew: string } }[]) => posted.filter((message) => message.type === "scene").map((message) => message.scene!.crew);

    it("changes only the stage when there is no theme to follow", async () => {
      start({ "workbench.colorTheme": "aespa-drama" });
      const { posted, send } = showView();
      send({ type: "ready" });
      send({ type: "era", go: "next" });
      await vi.advanceTimersByTimeAsync(0);
      send({ type: "era", go: "previous" });
      await vi.advanceTimersByTimeAsync(0);
      editor.now.pick = 0;
      send({ type: "era", go: "choose" });
      await vi.advanceTimersByTimeAsync(0);
      expect(shown(posted)).toEqual(["whiplash", "dirty-work", "whiplash", "black-mamba"]);
      expect(editor.now.ran).toEqual([]);
      expect(state.get("stageEra")).toBe("black-mamba");
      codeMinute();
      expect(saved().minutes).toEqual({ "black-mamba/winter": 1 });
    });

    it("leaves the era alone when nothing is picked from the list", async () => {
      start({});
      await editor.now.commands.get("aespaBuddy.chooseEra")!();
      expect(state.has("stageEra")).toBe(false);
    });

    it("goes through aespa Themes while following its color theme, from the page and by command", async () => {
      editor.now.hasThemes = true;
      start({ "workbench.colorTheme": "aespa-drama" });
      const { posted, send } = showView();
      send({ type: "ready" });
      send({ type: "era", go: "next" });
      send({ type: "era", go: "choose" });
      await editor.now.commands.get("aespaBuddy.previousEra")!();
      expect(editor.now.ran).toEqual(["aespa.nextEra", "aespa.chooseEra", "aespa.previousEra"]);
      expect(state.has("stageEra")).toBe(false);
      set({ "workbench.colorTheme": "aespa-armageddon" });
      expect(shown(posted)).toEqual(["drama", "armageddon"]);
      codeMinute();
      expect(saved().minutes).toEqual({ "armageddon/winter": 1 });
    });

    it("goes back to its own era when the setting, the theme or aespa Themes goes away", () => {
      editor.now.hasThemes = true;
      state.set("stageEra", "girls");
      start({ "workbench.colorTheme": "aespa-drama" });
      const { posted, send } = showView();
      send({ type: "ready" });
      set({ "aespaBuddy.followTheme": false });
      set({ "aespaBuddy.followTheme": true });
      set({ "workbench.colorTheme": "Dark 2026" });
      set({ "workbench.colorTheme": "aespa-drama" });
      editor.now.hasThemes = false;
      editor.now.extensions.fire();
      expect(shown(posted)).toEqual(["drama", "girls", "drama", "girls", "drama", "girls"]);
    });
  });

  it("earns with the view hidden, towards the card of whoever is on stage", () => {
    state.set("stageMember", "karina");
    state.set("stageEra", "drama");
    const stage = start({ "aespaBuddy.enabled": true });
    for (let i = 0; i < 15; i++) {
      codeMinute();
    }
    expect(saved()).toMatchObject({ earned: 30, minutes: { "drama/karina": 15 } });
    expect(stage.level()).toBe(2);
    save();
    save();
    // Two streams, for the encore that LV 2 set off.
    expect(saved().earned).toBe(32);
  });

  it("earns nothing in a window without the focus, or from documents that are not files", () => {
    start({ "aespaBuddy.enabled": true });
    codeMinute("output");
    editor.now.window.focused = false;
    codeMinute();
    editor.now.window.focused = true;
    codeMinute();
    expect(saved().earned).toBe(2);
  });

  it("pays for a clean task run, not a failed one", () => {
    start({ "aespaBuddy.enabled": true });
    codeMinute();
    editor.now.tasks.fire({ exitCode: 1 });
    expect(saved().earned).toBe(2);
    editor.now.tasks.fire({ exitCode: 0 });
    editor.now.tasks.fire({ exitCode: 0 });
    expect(saved().earned).toBe(5);
  });

  it("pays for a save only when it writes changes to a file", () => {
    start({ "aespaBuddy.enabled": true });
    codeMinute();
    save(false);
    save(true, "output");
    expect(saved().earned).toBe(2);
    save();
    expect(saved().earned).toBe(3);
  });

  it("pays an active minute for each way of moving about in a file, once a minute", () => {
    start({ "aespaBuddy.enabled": true });
    const inFile = { document: { uri: { scheme: "file" } } };
    const inOutput = { document: { uri: { scheme: "output" } } };
    const ways: [string, () => void][] = [
      ["selection", () => editor.now.selections.fire({ textEditor: inFile })],
      ["scrolling", () => editor.now.scrolls.fire({ textEditor: inFile })],
      ["switching", () => editor.now.editors.fire(inFile)],
      ["debugging", () => editor.now.debugStarts.fire({})],
      ["done debugging", () => editor.now.debugStops.fire({})],
    ];
    ways.forEach(([way, act], i) => {
      vi.advanceTimersByTime(60_000);
      editor.now.selections.fire({ textEditor: inOutput });
      editor.now.editors.fire(undefined);
      act();
      act();
      expect(saved().earned, way).toBe(i + 1);
    });
    editor.now.window.focused = false;
    vi.advanceTimersByTime(60_000);
    ways.forEach(([, act]) => act());
    expect(saved().earned).toBe(ways.length);
  });

  it("pays for a command in this window's terminals without the focus, and keeps nothing of what it was", () => {
    start({ "aespaBuddy.enabled": true });
    editor.now.window.focused = false;
    run("  ");
    run("deploy --token hunter2");
    run("ls");
    expect(saved().earned).toBe(1);
    expect(readFileSync(join(folder, "membership.json"), "utf8")).not.toMatch(/deploy|hunter2/);
    vi.advanceTimersByTime(10_000);
    run("ls");
    expect(saved().earned).toBe(2);
  });

  it("pays a task once, not again for the command the task runs in its terminal", () => {
    start({ "aespaBuddy.enabled": true });
    const execution = {};
    editor.now.taskStarts.fire({ execution });
    // The editor reports the task's command before the task's process, and your own command can land in between.
    run("npm run build", 7);
    run("ls", 1);
    expect(existsSync(join(folder, "membership.json"))).toBe(false);
    editor.now.taskProcesses.fire({ execution, processId: 7 });
    expect(saved().earned).toBe(1);
    editor.now.tasks.fire({ execution, exitCode: 0 });
    editor.now.taskEnds.fire({ execution });
    expect(saved().earned).toBe(4);
    // A task that keeps the terminal and runs again is still the task.
    vi.advanceTimersByTime(60_000);
    run("npm run build", 7);
    expect(saved().earned).toBe(4);
    run("ls", 1);
    expect(saved().earned).toBe(5);
  });

  describe("with Git", () => {
    let repository: { state: { HEAD: { name: string; commit: string }; onDidChange: unknown }; getCommit: (hash: string) => Promise<{ parents: string[] }> };
    let changes: InstanceType<typeof editor.Emitter>;
    const parents: Record<string, string[]> = { b: ["a"], c: ["b"], d: ["c"], pulled: ["x"] };

    beforeEach(async () => {
      changes = new editor.Emitter();
      repository = { state: { HEAD: { name: "main", commit: "a" }, onDidChange: changes.event }, getCommit: async (hash) => ({ parents: parents[hash] ?? [] }) };
      editor.now.git = { activate: async () => ({ getAPI: () => ({ repositories: [repository], onDidOpenRepository: new editor.Emitter().event }) }) };
      codeMinuteAfterStart();
      await vi.advanceTimersByTimeAsync(0);
    });
    const codeMinuteAfterStart = () => {
      start({ "aespaBuddy.enabled": true });
      codeMinute();
    };
    const move = async (commit: string, name = "main") => {
      repository.state.HEAD = { name, commit };
      changes.fire();
      await vi.advanceTimersByTimeAsync(0);
    };

    it("pays for a new commit on the same branch, even without the focus", async () => {
      editor.now.window.focused = false;
      await move("b");
      expect(saved().earned).toBe(7);
      await move("b");
      expect(saved()).toMatchObject({ earned: 7, lastCommit: "b" });
    });

    it("pays nothing for a checkout, a reset or a pull of several commits", async () => {
      await move("b", "other");
      await move("a", "other");
      await move("pulled", "other");
      expect(saved().earned).toBe(2);
    });

    it("makes her cheer", async () => {
      const { posted } = showView();
      await vi.advanceTimersByTimeAsync(0);
      await move("b");
      expect(posted.filter((message) => message.activity === "win")).toHaveLength(1);
    });

    it("stops with the stage", async () => {
      set({ "aespaBuddy.enabled": false });
      expect(changes.listeners.size).toBe(0);
      await move("b");
      expect(saved().earned).toBe(2);
    });
  });

  it("counts an encore down for the status bar, and picks up one started in another window", () => {
    const stage = start({ "aespaBuddy.enabled": true });
    const seen: number[] = [];
    stage.onDidChange(() => seen.push(stage.encore()));
    expect(stage.encore()).toBe(0);
    openStageStore(join(folder, "membership.json")).update((membership) => ({ ...membership, earned: 30, encoreUntil: NOON + ENCORE_MS }));
    vi.advanceTimersByTime(30_000);
    expect([stage.level(), stage.encore()]).toEqual([2, 15]);
    vi.advanceTimersByTime(ENCORE_MS);
    expect([...new Set(seen)]).toEqual([15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  });

  describe("with Claude Code", () => {
    let claude: string;
    const settings = () => JSON.parse(readFileSync(join(claude, "settings.json"), "utf8"));
    const command = (id: string) => editor.now.commands.get(id)!();
    /** Write an event as the hook would, and give the log time to be read. */
    const log = (event: string, session = "s1", cwd = "/work/app") => {
      appendFileSync(join(claude, "aespa-buddy", "events.jsonl"), `${JSON.stringify({ v: 1, t: Date.now(), session, event, cwd })}\n`);
      vi.advanceTimersByTime(500);
    };
    const connect = async () => {
      editor.now.answer = "Connect";
      await command("aespaBuddy.connectClaude");
    };

    beforeEach(() => {
      claude = join(folder, "home", ".claude");
    });

    it("touches nothing until it is asked to connect, and nothing when the answer is no", async () => {
      start({ "aespaBuddy.enabled": true });
      mkdirSync(claude, { recursive: true });
      await command("aespaBuddy.connectClaude");
      expect(editor.now.question).toMatchObject({ modal: true, detail: expect.stringContaining(HOOK_COMMAND) });
      expect(editor.now.question!.detail).toContain("~/.claude/settings.json");
      expect(readdirSync(claude)).toEqual([]);
      // A log that is there anyway is not read.
      mkdirSync(join(claude, "aespa-buddy"));
      log("prompt");
      expect(existsSync(join(folder, "membership.json"))).toBe(false);
    });

    it("adds its hooks beside what is there, keeps a copy, and takes only its own out again", async () => {
      start({ "aespaBuddy.enabled": false });
      mkdirSync(claude, { recursive: true });
      const theirs = { model: "opus", hooks: { Stop: [{ hooks: [{ type: "command", command: 'python3 "$HOME/.claude/digimon/hook.py"' }] }] } };
      const text = JSON.stringify(theirs);
      writeFileSync(join(claude, "settings.json"), text, { mode: 0o640 });
      await connect();
      expect(hookState(settings())).toBe("connected");
      expect(settings()).toMatchObject({ model: "opus", hooks: { Stop: [theirs.hooks.Stop[0], {}] } });
      expect(statSync(join(claude, "settings.json")).mode & 0o777).toBe(0o640);
      expect(readFileSync(join(claude, "settings.json.aespa-buddy-backup"), "utf8")).toBe(text);
      expect(readFileSync(join(claude, "aespa-buddy", "hook.py"), "utf8")).toBe(readFileSync(join(ROOT, "claude-hook/hook.py"), "utf8"));
      await command("aespaBuddy.disconnectClaude");
      expect(settings()).toEqual(theirs);
      // The copy is still the file from before the hooks.
      expect(readFileSync(join(claude, "settings.json.aespa-buddy-backup"), "utf8")).toBe(text);
      expect(readdirSync(claude).sort()).toEqual(["aespa-buddy", "settings.json", "settings.json.aespa-buddy-backup"]);
    });

    it("leaves settings it cannot make sense of alone", async () => {
      start({ "aespaBuddy.enabled": true });
      mkdirSync(claude, { recursive: true });
      for (const text of ["{ // comment\n}", "[]", '{"hooks":{"Stop":{"command":"x"}}}']) {
        writeFileSync(join(claude, "settings.json"), text);
        await connect();
        expect(readFileSync(join(claude, "settings.json"), "utf8")).toBe(text);
        expect(editor.now.messages.at(-1)).toMatch(/^Claude Code's settings were not changed/);
      }
      expect(readdirSync(claude)).toEqual(["settings.json"]);
    });

    it("pays for prompts and work, and has her sing meanwhile", async () => {
      start({ "aespaBuddy.enabled": true });
      await connect();
      const { posted, send } = showView();
      const said = () => posted.filter((message) => message.type === "claude").map((message) => message.working);
      send({ type: "ready" });
      expect(said()).toEqual([]);
      log("prompt");
      expect(saved().earned).toBe(2);
      expect(said()).toEqual([true]);
      // The page loads again, as it does whenever the view is shown.
      send({ type: "ready" });
      expect(said()).toEqual([true, true]);
      vi.advanceTimersByTime(90_000);
      log("rest");
      expect(saved()).toMatchObject({ earned: 2 + 3, minutes: { "whiplash/winter": 2 } });
      expect(said()).toEqual([true, true, false]);
    });

    it("stops her singing when a session goes silent for good", async () => {
      start({ "aespaBuddy.enabled": true });
      await connect();
      const { posted } = showView();
      log("work");
      vi.advanceTimersByTime(11 * 60_000);
      expect(posted.filter((message) => message.type === "claude").map((message) => message.working)).toEqual([true, false]);
    });

    it("is paid once for a session two windows follow", async () => {
      start({ "aespaBuddy.enabled": true });
      await connect();
      start({ "aespaBuddy.enabled": true });
      log("prompt");
      vi.advanceTimersByTime(30_000);
      log("rest");
      expect(saved().earned).toBe(3);
    });

    it("follows only this window's folders in the workspace scope", async () => {
      start({ "aespaBuddy.enabled": true, "aespaBuddy.claude.scope": "workspace" });
      editor.now.folders = [{ uri: { fsPath: "/work/app" } }];
      await connect();
      log("prompt", "other", "/work/app-two");
      expect(existsSync(join(folder, "membership.json"))).toBe(false);
      log("prompt", "inside", "/work/app/src");
      expect(saved().earned).toBe(2);
    });

    it("follows nothing with its setting or the stage off, or once disconnected", async () => {
      start({ "aespaBuddy.enabled": true });
      await connect();
      log("prompt", "a");
      expect(saved().earned).toBe(2);
      set({ "aespaBuddy.claude.enabled": false });
      log("prompt", "b");
      set({ "aespaBuddy.claude.enabled": true, "aespaBuddy.enabled": false });
      log("prompt", "c");
      set({ "aespaBuddy.enabled": true });
      await command("aespaBuddy.disconnectClaude");
      log("prompt", "d");
      expect(saved().earned).toBe(2);
    });
  });

  it("gives whoever is on stage a gift when the rules allow it, and tells the page", () => {
    start({ "aespaBuddy.enabled": true });
    const { posted, send, hide } = showView();
    send({ type: "ready" });
    expect(posted.map((message) => message.type)).toEqual(["scene", "album", "membership"]);
    for (let i = 0; i < 10; i++) {
      codeMinute();
    }
    send({ type: "member", member: "giselle" });
    send({ type: "give", gift: "wreath" });
    send({ type: "give", gift: "constructor" });
    expect(saved().spent).toBe(0);
    send({ type: "give", gift: "letter" });
    expect(saved()).toMatchObject({ spent: 20, shelves: { giselle: { owned: [], letters: 1 } } });
    expect(posted.at(-1)?.membership?.spent).toBe(20);
    hide();
    const before = posted.length;
    codeMinute();
    expect(posted).toHaveLength(before);
    expect(saved().earned).toBe(22);
  });

  it("resets only after the question is answered", async () => {
    const stage = start({ "aespaBuddy.enabled": true });
    for (let i = 0; i < 15; i++) {
      codeMinute();
    }
    const reset = editor.now.commands.get("aespaBuddy.resetProgress")!;
    await reset();
    expect(saved().earned).toBe(30);
    editor.now.answer = "Reset";
    await reset();
    expect(saved()).toMatchObject({ earned: 0, minutes: {} });
    expect(stage.level()).toBe(1);
  });

  it("shows what another window earned once this one has the focus again", () => {
    const stage = start({ "aespaBuddy.enabled": true });
    openStageStore(join(folder, "membership.json")).update((membership) => ({ ...membership, earned: 750 }));
    expect(stage.level()).toBe(1);
    editor.now.windowState.fire({ focused: false });
    expect(stage.level()).toBe(1);
    editor.now.windowState.fire({ focused: true });
    expect(stage.level()).toBe(6);
  });
});
