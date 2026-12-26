/**
 * The stage: a secondary side bar view with the active era's backdrop and one of its crew,
 * who sings while you type and cheers when you save. Off unless `aespa.stage` is on.
 * While it is on, coding earns streams even with the view hidden, though there is no page then.
 * While it is off, nothing listens to the editor.
 */
import { randomBytes } from "node:crypto";
import * as vscode from "vscode";
import { ALBUM } from "../stage/album.js";
import { isGiftId } from "../stage/gifts.js";
import { give, levelAt, startMembership } from "../stage/membership.js";
import type { Activity } from "../stage/mood.js";
import { ERA_COMMANDS, isEraMove } from "../stage/moves.js";
import { sceneFor, stageHtml, type Scene, type StageMessage, type StageRequest } from "../stage/scene.js";
import { onEdit, onWin } from "./activity.js";
import { createStageProgress, type StageProgress } from "./stageProgress.js";
import { openStageStore } from "./stageStore.js";

const STAGE = "aespa.stage";
const STAGE_VIEW = "aespa.stageView";
const COLOR_THEME = "workbench.colorTheme";
/** globalState key: the member last picked for the stage. */
const STAGE_MEMBER = "stageMember";
/** Typing posts at most one message per this many milliseconds. */
const TYPING_GAP_MS = 500;

function config(): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration();
}

function currentScene(state: vscode.Memento): Scene {
  return sceneFor(config().get<string>(COLOR_THEME), state.get(STAGE_MEMBER));
}

/** Feed the page the scene, editor activity and the membership until the returned disposable is disposed. */
function feedStage(webview: vscode.Webview, state: vscode.Memento, progress: StageProgress): vscode.Disposable {
  const post = (message: StageMessage) => void webview.postMessage(message);
  const act = (activity: Activity) => post({ type: "activity", activity });
  const scene = () => post({ type: "scene", scene: currentScene(state) });
  let lastTyping = 0;
  return vscode.Disposable.from(
    // The page says it is ready each time it loads, which is every time the view is shown.
    webview.onDidReceiveMessage((message: StageRequest) => {
      if (message.type === "ready") {
        scene();
        post({ type: "album", album: ALBUM });
        progress.refresh();
      } else if (message.type === "member") {
        void state.update(STAGE_MEMBER, message.member);
      } else if (message.type === "era" && isEraMove(message.go)) {
        void vscode.commands.executeCommand(ERA_COMMANDS[message.go]);
      } else if (message.type === "give" && isGiftId(message.gift)) {
        const { member } = currentScene(state);
        progress.change((membership) => give(membership, member, message.gift));
      }
    }),
    progress.onDidChange((membership) => post({ type: "membership", membership })),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(COLOR_THEME)) {
        scene();
      }
    }),
    onEdit(() => {
      const now = Date.now();
      if (now - lastTyping >= TYPING_GAP_MS) {
        lastTyping = now;
        act("type");
      }
    }),
    onWin(() => act("win")),
  );
}

function resolveStage(context: vscode.ExtensionContext, view: vscode.WebviewView, progress: StageProgress): void {
  const extensionUri = context.extensionUri;
  const dist = vscode.Uri.joinPath(extensionUri, "dist");
  const sprites = vscode.Uri.joinPath(extensionUri, "media", "stage");
  const fonts = vscode.Uri.joinPath(extensionUri, "media", "fonts");
  const webview = view.webview;
  webview.options = { enableScripts: true, localResourceRoots: [dist, sprites, fonts] };
  // Listen before the page loads so its first "ready" is heard.
  let feeding: vscode.Disposable | undefined;
  const sync = () => {
    if (view.visible && !feeding) {
      feeding = feedStage(webview, context.globalState, progress);
    } else if (!view.visible && feeding) {
      feeding.dispose();
      feeding = undefined;
    }
  };
  view.onDidChangeVisibility(sync);
  view.onDidDispose(() => feeding?.dispose());
  sync();
  webview.html = stageHtml({
    cspSource: webview.cspSource,
    nonce: randomBytes(16).toString("hex"),
    scriptUri: webview.asWebviewUri(vscode.Uri.joinPath(dist, "stage.js")).toString(),
    spritesUri: webview.asWebviewUri(sprites).toString(),
    fontUri: webview.asWebviewUri(vscode.Uri.joinPath(fonts, "PixelifySans.ttf")).toString(),
  });
}

/** Open the stage, turning it on first if it is off. */
async function showStage(): Promise<void> {
  if (!config().get<boolean>(STAGE, false)) {
    await config().update(STAGE, true, vscode.ConfigurationTarget.Global);
  }
  await vscode.commands.executeCommand(`${STAGE_VIEW}.focus`);
}

async function toggleStage(): Promise<void> {
  if (config().get<boolean>(STAGE, false)) {
    await config().update(STAGE, false, vscode.ConfigurationTarget.Global);
  } else {
    await showStage();
  }
}

async function resetProgress(progress: StageProgress): Promise<void> {
  const reset = "Reset";
  const answer = await vscode.window.showWarningMessage("Reset your stage progress?", { modal: true, detail: "Your level, streams, every member's gifts and all photocards go back to the start. This cannot be undone." }, reset);
  if (answer === reset && !progress.change(startMembership)) {
    void vscode.window.showErrorMessage("Stage progress was not reset: its file cannot be read, or a newer version of aespa Themes saved it.");
  }
}

/** What the rest of the extension may know about the stage. */
export interface StageStatus {
  /** The level, while the stage is on. */
  level(): number | undefined;
  /** Fires when the level may have changed, or the stage was turned on or off. */
  onDidChange: vscode.Event<void>;
}

export function registerStage(context: vscode.ExtensionContext): StageStatus {
  const store = openStageStore(vscode.Uri.joinPath(context.globalStorageUri, "membership.json").fsPath);
  const progress = createStageProgress(store, () => currentScene(context.globalState));
  const changed = new vscode.EventEmitter<void>();
  const isOn = () => config().get<boolean>(STAGE, false);
  const follow = () => (isOn() ? progress.start() : progress.stop());
  follow();
  context.subscriptions.push(
    progress,
    changed,
    progress.onDidChange(() => changed.fire()),
    vscode.window.registerWebviewViewProvider(STAGE_VIEW, { resolveWebviewView: (view) => resolveStage(context, view, progress) }),
    vscode.commands.registerCommand("aespa.showStage", showStage),
    vscode.commands.registerCommand("aespa.toggleStage", toggleStage),
    vscode.commands.registerCommand("aespa.resetStageProgress", () => resetProgress(progress)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(STAGE)) {
        follow();
        changed.fire();
      }
    }),
  );
  return { level: () => (isOn() ? levelAt(progress.membership.earned) : undefined), onDidChange: changed.event };
}
