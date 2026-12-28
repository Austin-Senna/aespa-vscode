/** What the stage follows in the editor, its terminals and its tasks. Commits are in git.ts. */
import * as vscode from "vscode";
import { commands } from "../stage/commands.js";

/** Whether a document is something you write, not an output channel, a settings page or one side of a diff. */
function isYours({ uri }: vscode.TextDocument): boolean {
  return uri.scheme === "file" || uri.scheme === "untitled";
}

/** Call back with the text each edit to a file or an untitled document inserted; a deletion inserts nothing. */
export function onEdit(listener: (inserted: string) => void): vscode.Disposable {
  return vscode.workspace.onDidChangeTextDocument((e) => {
    if (e.contentChanges.length > 0 && isYours(e.document)) {
      listener(e.contentChanges.map((change) => change.text).join(""));
    }
  });
}

/** Call back on anything that shows someone is at the editor: moving the cursor, scrolling, switching editor, or starting or stopping the debugger. */
export function onInteraction(listener: () => void): vscode.Disposable {
  const inEditor = (editor: vscode.TextEditor | undefined) => {
    if (editor && isYours(editor.document)) {
      listener();
    }
  };
  return vscode.Disposable.from(
    vscode.window.onDidChangeTextEditorSelection((e) => inEditor(e.textEditor)),
    vscode.window.onDidChangeTextEditorVisibleRanges((e) => inEditor(e.textEditor)),
    vscode.window.onDidChangeActiveTextEditor(inEditor),
    vscode.debug.onDidStartDebugSession(() => listener()),
    vscode.debug.onDidTerminateDebugSession(() => listener()),
  );
}

/** Call back on a save, with whether it wrote any changes. */
export function onSave(listener: (changed: boolean) => void): vscode.Disposable {
  // Once saved, a document no longer tells whether it had changes, so that is noted just before.
  const changed = new Set<string>();
  return vscode.Disposable.from(
    vscode.workspace.onWillSaveTextDocument(({ document }) => {
      if (document.isDirty && isYours(document)) {
        changed.add(document.uri.toString());
      }
    }),
    vscode.workspace.onDidSaveTextDocument((document) => listener(changed.delete(document.uri.toString()))),
  );
}

/** Call back on a task that finished cleanly. */
export function onCleanTask(listener: () => void): vscode.Disposable {
  return vscode.tasks.onDidEndTaskProcess((e) => {
    if (e.exitCode === 0) {
      listener();
    }
  });
}

/**
 * Call back when you start a command in one of this window's terminals. It needs shell integration, which VS Code sets up for the usual shells.
 * The start rather than the end, because by then zsh can report the command line as empty.
 * A task's own command is left out: the task is what counts there.
 */
export function onCommand(listener: () => void): vscode.Disposable {
  const mine = commands<vscode.TaskExecution>(listener);
  return vscode.Disposable.from(
    vscode.tasks.onDidStartTask((e) => mine.taskStarted(e.execution)),
    vscode.tasks.onDidStartTaskProcess((e) => mine.taskProcess(e.execution, e.processId)),
    vscode.tasks.onDidEndTask((e) => mine.taskEnded(e.execution)),
    vscode.window.onDidStartTerminalShellExecution((e) => {
      if (e.execution.commandLine.value.trim() !== "") {
        void e.terminal.processId.then(mine.command);
      }
    }),
  );
}
