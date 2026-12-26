/** aespa Buddy: the stage, and a status bar button with your level that opens it. */
import * as vscode from "vscode";
import { statusText } from "../stage/statusText.js";
import { registerStage } from "./stage.js";

const STATUS_BAR = "aespaBuddy.statusBar";

export function activate(context: vscode.ExtensionContext): void {
  const stage = registerStage(context);
  const button = vscode.window.createStatusBarItem("aespaBuddy.level", vscode.StatusBarAlignment.Right, 9);
  button.name = "aespa Buddy";
  button.command = "aespaBuddy.show";

  const refresh = () => {
    const level = stage.level();
    if (level === undefined || !vscode.workspace.getConfiguration().get<boolean>(STATUS_BAR, true)) {
      button.hide();
      return;
    }
    const encore = stage.encore();
    button.text = statusText(level, encore);
    button.tooltip = encore > 0 ? "Encore: streams count double. Click to show the stage." : "Show the stage";
    button.show();
  };
  context.subscriptions.push(
    button,
    stage.onDidChange(refresh),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(STATUS_BAR)) {
        refresh();
      }
    }),
  );
  refresh();
}

export function deactivate(): void {}
