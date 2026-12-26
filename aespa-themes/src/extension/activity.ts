/** The editor activity the stage follows: edits to documents, and wins. */
import * as vscode from "vscode";

/** Call back with the text each edit to a file or an untitled document inserted; a deletion inserts nothing. */
export function onEdit(listener: (inserted: string) => void): vscode.Disposable {
  return vscode.workspace.onDidChangeTextDocument((e) => {
    const scheme = e.document.uri.scheme;
    if (e.contentChanges.length > 0 && (scheme === "file" || scheme === "untitled")) {
      listener(e.contentChanges.map((change) => change.text).join(""));
    }
  });
}

/** Call back on a save, or a task that finished cleanly. */
export function onWin(listener: () => void): vscode.Disposable {
  return vscode.Disposable.from(
    vscode.workspace.onDidSaveTextDocument(() => listener()),
    vscode.tasks.onDidEndTaskProcess((e) => {
      if (e.exitCode === 0) {
        listener();
      }
    }),
  );
}
