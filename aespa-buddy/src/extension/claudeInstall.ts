/**
 * Connects Claude Code: a hook script in `~/.claude/aespa-buddy`, and entries that run it in Claude Code's own settings.
 * Nothing under `~/.claude` is read or written until the connect command is run, and it asks before it writes.
 */
import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import * as vscode from "vscode";
import { HOOK_COMMAND, HOOK_EVENTS, hookState, isClaudeSettings, withHooks, withoutHooks, type ClaudeSettings } from "../stage/claudeHooks.js";

/** Shown to people; the paths below are the real ones. */
const SETTINGS = "~/.claude/settings.json";
/** What `python3` prints when it is new enough for the hook. */
const PYTHON_OK = "ok";

const settingsFile = () => join(homedir(), ".claude", "settings.json");
const hookFile = () => join(homedir(), ".claude", "aespa-buddy", "hook.py");
export const eventsFile = () => join(homedir(), ".claude", "aespa-buddy", "events.jsonl");

/** Put the script that came with this version in place. The extension's own folder has another name in every version, so Claude Code is given a copy that stays put. */
export function installHook(extensionUri: vscode.Uri): void {
  const script = readFileSync(vscode.Uri.joinPath(extensionUri, "claude-hook", "hook.py").fsPath, "utf8");
  let installed: string | undefined;
  try {
    installed = readFileSync(hookFile(), "utf8");
  } catch {
    // Not there yet.
  }
  if (installed !== script) {
    mkdirSync(dirname(hookFile()), { recursive: true, mode: 0o700 });
    writeFileSync(hookFile(), script);
  }
}

/** Claude Code's settings, empty when it has none. Throws, with a message for the user, when they cannot be read or are not laid out as expected. */
function readSettings(): ClaudeSettings {
  let text: string;
  try {
    text = readFileSync(settingsFile(), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return {};
    }
    throw error;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error(`${SETTINGS} is not valid JSON.`);
  }
  if (!isClaudeSettings(raw)) {
    throw new Error(`the hooks in ${SETTINGS} are not laid out as expected.`);
  }
  return raw;
}

/**
 * Replace the settings in one step, so Claude Code never finds half a file. `keepCopy` first copies them as they are:
 * connecting does, so the copy is the file from before the hooks, and disconnecting leaves that copy alone.
 */
function writeSettings(settings: ClaudeSettings, keepCopy: boolean): void {
  // Settings kept elsewhere through a link are changed there, and the link stays.
  let target = settingsFile();
  let mode = 0o600;
  mkdirSync(dirname(target), { recursive: true });
  if (statSync(target, { throwIfNoEntry: false })) {
    target = realpathSync(target);
    mode = statSync(target).mode & 0o777;
    if (keepCopy) {
      copyFileSync(target, `${settingsFile()}.aespa-buddy-backup`);
    }
  }
  const temp = `${target}.aespa-buddy-tmp`;
  writeFileSync(temp, `${JSON.stringify(settings, null, 2)}\n`, { mode });
  renameSync(temp, target);
}

/** Whether `python3` runs the way the hook runs it, and is new enough for it. */
function hasPython(): Promise<boolean> {
  const probe = `import sys; print("${PYTHON_OK}" if sys.version_info >= (3, 8) else "old")`;
  return new Promise((resolve) => {
    execFile("python3", ["-I", "-S", "-c", probe], { timeout: 5000 }, (error, stdout) => resolve(!error && stdout.trim() === PYTHON_OK));
  });
}

function sayNotChanged(error: unknown): void {
  void vscode.window.showErrorMessage(`Claude Code's settings were not changed: ${error instanceof Error ? error.message : String(error)}`);
}

/** Connect after asking. Returns whether Claude Code is connected now. */
export async function connectClaude(extensionUri: vscode.Uri): Promise<boolean> {
  try {
    if (hookState(readSettings()) === "connected") {
      installHook(extensionUri);
      void vscode.window.showInformationMessage("Claude Code is already connected to aespa Buddy.");
      return true;
    }
    if (!(await hasPython())) {
      void vscode.window.showErrorMessage("Connecting Claude Code needs Python 3.8 or later as python3 on your PATH.");
      return false;
    }
    const connect = "Connect";
    const detail = [
      `This adds ${HOOK_EVENTS.length} background hooks to ${SETTINGS}, each running:`,
      HOOK_COMMAND,
      "The script is copied to that path. It writes down when a session gets a prompt, works or stops, with its session id and folder, in ~/.claude/aespa-buddy/events.jsonl. It never writes your prompts, code or tool output, and nothing leaves this machine.",
      `Your other settings and hooks stay as they are, and a copy is kept as settings.json.aespa-buddy-backup. "aespa Buddy: Disconnect Claude Code" takes the hooks out again.`,
    ].join("\n\n");
    if ((await vscode.window.showWarningMessage("Connect Claude Code to aespa Buddy?", { modal: true, detail }, connect)) !== connect) {
      return false;
    }
    installHook(extensionUri);
    // Read again: Claude Code may have changed its settings while the question was open.
    writeSettings(withHooks(readSettings()), true);
    void vscode.window.showInformationMessage("Claude Code is connected. Sessions you start from now on earn streams while aespa Buddy is on.");
    return true;
  } catch (error) {
    sayNotChanged(error);
    return false;
  }
}

/** Take the hooks out of Claude Code's settings. Returns whether they are gone. */
export function disconnectClaude(): boolean {
  try {
    const settings = readSettings();
    if (hookState(settings) === "missing") {
      void vscode.window.showInformationMessage("Claude Code is not connected to aespa Buddy.");
      return true;
    }
    writeSettings(withoutHooks(settings), false);
    void vscode.window.showInformationMessage("Claude Code is disconnected. Its log and hook script are still in ~/.claude/aespa-buddy, which you can delete.");
    return true;
  } catch (error) {
    sayNotChanged(error);
    return false;
  }
}
