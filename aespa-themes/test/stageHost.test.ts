import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionContext } from "vscode";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openStageStore } from "../src/extension/stageStore.js";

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
    saves: new Emitter(),
    tasks: new Emitter(),
    configuration: new Emitter(),
    windowState: new Emitter(),
    window: { focused: true },
    commands: new Map<string, () => unknown>(),
    provider: undefined as { resolveWebviewView(view: unknown): void } | undefined,
    answer: undefined as string | undefined,
  });
  return { Emitter, make, now: make() };
});

vi.mock("vscode", () => ({
  EventEmitter: editor.Emitter,
  Disposable: { from: (...all: { dispose(): void }[]) => ({ dispose: () => all.forEach((one) => one.dispose()) }) },
  Uri: { joinPath: (base: { fsPath: string }, ...parts: string[]) => ({ fsPath: [base.fsPath, ...parts].join("/") }) },
  ConfigurationTarget: { Global: 1 },
  workspace: {
    getConfiguration: () => ({ get: (key: string, fallback?: unknown) => editor.now.settings[key] ?? fallback }),
    onDidChangeConfiguration: (listener: never) => editor.now.configuration.event(listener),
    onDidChangeTextDocument: (listener: never) => editor.now.edits.event(listener),
    onDidSaveTextDocument: (listener: never) => editor.now.saves.event(listener),
  },
  tasks: { onDidEndTaskProcess: (listener: never) => editor.now.tasks.event(listener) },
  window: {
    get state() {
      return editor.now.window;
    },
    onDidChangeWindowState: (listener: never) => editor.now.windowState.event(listener),
    registerWebviewViewProvider: (_id: string, provider: never) => {
      editor.now.provider = provider;
      return { dispose() {} };
    },
    showWarningMessage: async () => editor.now.answer,
    showErrorMessage: async () => undefined,
  },
  commands: {
    registerCommand: (id: string, run: () => unknown) => {
      editor.now.commands.set(id, run);
      return { dispose() {} };
    },
    executeCommand: async () => undefined,
  },
}));

const { registerStage } = await import("../src/extension/stage.js");

const NOON = new Date(2026, 5, 10, 12).getTime();
const EDITOR_EVENTS = ["edits", "saves", "tasks", "windowState"] as const;

describe("the stage in VS Code", () => {
  let folder: string;
  let member: unknown;

  const start = (settings: Record<string, unknown>) => {
    editor.now.settings = settings;
    const context = {
      subscriptions: [],
      extensionUri: { fsPath: "/ext" },
      globalStorageUri: { fsPath: folder },
      globalState: { get: () => member, update: async (_key: string, value: unknown) => void (member = value) },
    };
    return registerStage(context as unknown as ExtensionContext);
  };
  const set = (settings: Record<string, unknown>) => {
    Object.assign(editor.now.settings, settings);
    editor.now.configuration.fire({ affectsConfiguration: (key: string) => key in settings });
  };
  const type = (texts: readonly string[], scheme = "file") => texts.forEach((text) => editor.now.edits.fire({ document: { uri: { scheme } }, contentChanges: [{ text }] }));
  /** Type enough for a coding minute, in the next clock minute. */
  const codeMinute = (scheme?: string) => {
    vi.advanceTimersByTime(60_000);
    type(["a", "b", "c", "d", "e"], scheme);
  };
  const saved = () => JSON.parse(readFileSync(join(folder, "membership.json"), "utf8"));
  const listening = () => EDITOR_EVENTS.map((event) => editor.now[event].listeners.size);

  /** Show the view, and collect what is posted to its page. */
  const showView = () => {
    const posted: { type: string; membership?: { spent: number } }[] = [];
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
    member = undefined;
    editor.now = editor.make();
  });
  afterEach(() => {
    vi.useRealTimers();
    rmSync(folder, { recursive: true });
  });

  it("lets the page read its script, sprites and font, and nothing else", () => {
    start({ "aespa.stage": true });
    const { view } = showView();
    const { localResourceRoots } = view.webview.options as { localResourceRoots: { fsPath: string }[] };
    expect(localResourceRoots.map((root) => root.fsPath.split("/").slice(-2).join("/"))).toEqual([expect.stringMatching(/dist$/), "media/stage", "media/fonts"]);
    expect(view.webview.html).toMatch(/url\("[^"]*media\/fonts\/PixelifySans\.ttf"\)/);
  });

  it("listens to the editor only while the setting is on", () => {
    const stage = start({ "aespa.stage": false });
    expect(listening()).toEqual([0, 0, 0, 0]);
    expect(stage.level()).toBeUndefined();
    set({ "aespa.stage": true });
    expect(listening()).toEqual([1, 1, 1, 1]);
    expect(stage.level()).toBe(1);
    set({ "aespa.stage": false });
    expect(listening()).toEqual([0, 0, 0, 0]);
    expect(stage.level()).toBeUndefined();
  });

  it("earns with the view hidden, towards the card of whoever is on stage", () => {
    member = "karina";
    const stage = start({ "aespa.stage": true, "workbench.colorTheme": "aespa-drama" });
    for (let i = 0; i < 15; i++) {
      codeMinute();
    }
    expect(saved()).toMatchObject({ earned: 30, minutes: { "drama/karina": 15 } });
    expect(stage.level()).toBe(2);
    editor.now.saves.fire();
    editor.now.saves.fire();
    expect(saved().earned).toBe(35);
  });

  it("earns nothing in a window without the focus, or from documents that are not files", () => {
    start({ "aespa.stage": true });
    codeMinute("output");
    editor.now.window.focused = false;
    codeMinute();
    editor.now.window.focused = true;
    codeMinute();
    expect(saved().earned).toBe(2);
  });

  it("counts a clean task run as a win, not a failed one", () => {
    start({ "aespa.stage": true });
    codeMinute();
    codeMinute();
    codeMinute();
    editor.now.tasks.fire({ exitCode: 1 });
    expect(saved().earned).toBe(6);
    editor.now.tasks.fire({ exitCode: 0 });
    expect(saved().earned).toBe(11);
  });

  it("gives whoever is on stage a gift when the rules allow it, and tells the page", () => {
    start({ "aespa.stage": true });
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
    const stage = start({ "aespa.stage": true });
    for (let i = 0; i < 15; i++) {
      codeMinute();
    }
    const reset = editor.now.commands.get("aespa.resetStageProgress")!;
    await reset();
    expect(saved().earned).toBe(30);
    editor.now.answer = "Reset";
    await reset();
    expect(saved()).toMatchObject({ earned: 0, minutes: {} });
    expect(stage.level()).toBe(1);
  });

  it("shows what another window earned once this one has the focus again", () => {
    const stage = start({ "aespa.stage": true });
    openStageStore(join(folder, "membership.json")).update((membership) => ({ ...membership, earned: 750 }));
    expect(stage.level()).toBe(1);
    editor.now.windowState.fire({ focused: false });
    expect(stage.level()).toBe(1);
    editor.now.windowState.fire({ focused: true });
    expect(stage.level()).toBe(6);
  });
});
