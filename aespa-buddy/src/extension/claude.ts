/**
 * Follows Claude Code sessions through the event log their hook writes: each event is passed on to be paid for,
 * and she sings while one is at work. Reads nothing until Claude Code has been connected.
 */
import { isAbsolute, relative } from "node:path";
import * as vscode from "vscode";
import { isAtWork, noteEvent, parseEvent, type AtWork, type ClaudeEvent } from "../stage/claude.js";
import { connectClaude, disconnectClaude, eventsFile, installHook } from "./claudeInstall.js";
import { followLines } from "./claudeLog.js";

const CLAUDE = "aespaBuddy.claude";
/** globalState key: whether the connect command has been run, and not undone. */
const CONNECTED = "claudeConnected";
/** How often to look for sessions that went silent. */
const REFRESH_MS = 15_000;

export interface ClaudeFollower extends vscode.Disposable {
  /** Whether a session is at work now, as far as this window follows them. */
  readonly working: boolean;
  readonly onDidChangeWorking: vscode.Event<boolean>;
  start(): void;
  stop(): void;
}

/** Whether a folder is one of these, or inside one. */
export function isWithin(folder: string, folders: readonly string[]): boolean {
  return folders.some((outer) => {
    const path = relative(outer, folder);
    return path === "" || (path.split(/[\\/]/)[0] !== ".." && !isAbsolute(path));
  });
}

function inScope({ cwd }: ClaudeEvent): boolean {
  if (vscode.workspace.getConfiguration().get<string>(`${CLAUDE}.scope`, "all") !== "workspace") {
    return true;
  }
  return isWithin(
    cwd,
    (vscode.workspace.workspaceFolders ?? []).map((folder) => folder.uri.fsPath),
  );
}

export function createClaudeFollower(context: vscode.ExtensionContext, onEvent: (event: ClaudeEvent) => void): ClaudeFollower {
  const changed = new vscode.EventEmitter<boolean>();
  /** Set between `start` and `stop`. */
  let watching: vscode.Disposable | undefined;
  let following: vscode.Disposable | undefined;
  let atWork: AtWork = new Map();
  let working = false;

  const refresh = () => {
    const now = isAtWork(atWork, Date.now());
    if (now !== working) {
      working = now;
      changed.fire(now);
    }
  };
  const follow = () => {
    try {
      installHook(context.extensionUri);
    } catch {
      // The copy from the last version still works, and there is no way to replace it now.
    }
    const log = followLines(eventsFile(), (line) => {
      const event = parseEvent(line);
      if (event && inScope(event)) {
        atWork = noteEvent(atWork, event);
        refresh();
        onEvent(event);
      }
    });
    const timer = setInterval(refresh, REFRESH_MS);
    return vscode.Disposable.from(log, { dispose: () => clearInterval(timer) });
  };
  const leave = () => {
    following?.dispose();
    following = undefined;
    atWork = new Map();
    refresh();
  };
  /** Follow or stop following, whichever the stage, the connection and the setting now ask for. */
  const sync = () => {
    const should = watching && context.globalState.get(CONNECTED, false) && vscode.workspace.getConfiguration().get(`${CLAUDE}.enabled`, true);
    if (should && !following) {
      following = follow();
    } else if (!should) {
      leave();
    }
  };
  const setConnected = async (connected: boolean) => {
    await context.globalState.update(CONNECTED, connected);
    sync();
  };

  const stop = () => {
    watching?.dispose();
    watching = undefined;
    sync();
  };

  const listening = vscode.Disposable.from(
    vscode.commands.registerCommand("aespaBuddy.connectClaude", async () => {
      if (await connectClaude(context.extensionUri)) {
        await setConnected(true);
      }
    }),
    vscode.commands.registerCommand("aespaBuddy.disconnectClaude", async () => {
      if (disconnectClaude()) {
        await setConnected(false);
      }
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(CLAUDE)) {
        // Sessions noted under the old scope may not belong under the new one.
        leave();
        sync();
      }
    }),
  );

  return {
    get working() {
      return working;
    },
    onDidChangeWorking: changed.event,
    start() {
      // Another window may connect or disconnect while this one is in the background.
      watching ??= vscode.window.onDidChangeWindowState((state) => {
        if (state.focused) {
          sync();
        }
      });
      sync();
    },
    stop,
    dispose() {
      listening.dispose();
      stop();
      changed.dispose();
    },
  };
}
