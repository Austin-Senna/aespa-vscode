/**
 * The stage: a secondary side bar view with an era's backdrop and one of its crew,
 * who sings while you type or Claude Code works and cheers when you save.
 * While `aespaBuddy.enabled` is on, what you do earns streams even with the view hidden, though there is no page then.
 * While it is off, nothing listens to the editor or to Claude Code.
 */
import { randomBytes } from "node:crypto";
import * as vscode from "vscode";
import { ALBUM } from "../stage/album.js";
import { isGiftId } from "../stage/gifts.js";
import { encoreMinutes, give, levelAt, startMembership } from "../stage/membership.js";
import type { Activity } from "../stage/mood.js";
import { isEraMove } from "../stage/moves.js";
import { sceneFor, stageHtml, type Scene, type StageMessage, type StageRequest } from "../stage/scene.js";
import { onCleanTask, onEdit, onSave } from "./activity.js";
import { createClaudeFollower, type ClaudeFollower } from "./claude.js";
import { createEraSwitch, type EraSwitch } from "./eraSwitch.js";
import { onCommit } from "./git.js";
import { createStageProgress, type StageProgress } from "./stageProgress.js";
import { openStageStore } from "./stageStore.js";

const ENABLED = "aespaBuddy.enabled";
const STAGE_VIEW = "aespaBuddy.stage";
/** globalState key: the member last picked for the stage. */
const STAGE_MEMBER = "stageMember";
/** Typing posts at most one message per this many milliseconds. */
const TYPING_GAP_MS = 500;

function config(): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration();
}

function isOn(): boolean {
  return config().get<boolean>(ENABLED, true);
}

/** What a view needs to show the stage, and to keep it going. */
interface Stage {
  eras: EraSwitch;
  progress: StageProgress;
  claude: ClaudeFollower;
  state: vscode.Memento;
}

function currentScene({ eras, state }: Pick<Stage, "eras" | "state">): Scene {
  return sceneFor(eras.current.era, state.get(STAGE_MEMBER));
}

/** Feed the page the scene, what you and Claude Code are doing and the membership until the returned disposable is disposed. */
function feedStage(webview: vscode.Webview, stage: Stage): vscode.Disposable {
  const { eras, progress, claude, state } = stage;
  const post = (message: StageMessage) => void webview.postMessage(message);
  const act = (activity: Activity) => post({ type: "activity", activity });
  const scene = () => post({ type: "scene", scene: currentScene(stage) });
  let lastTyping = 0;
  return vscode.Disposable.from(
    // The page says it is ready each time it loads, which is every time the view is shown.
    webview.onDidReceiveMessage((message: StageRequest) => {
      if (message.type === "ready") {
        scene();
        post({ type: "album", album: ALBUM });
        progress.refresh();
        if (claude.working) {
          post({ type: "claude", working: true });
        }
      } else if (message.type === "member") {
        void state.update(STAGE_MEMBER, message.member);
      } else if (message.type === "era" && isEraMove(message.go)) {
        void eras.move(message.go);
      } else if (message.type === "give" && isGiftId(message.gift)) {
        const { member } = currentScene(stage);
        progress.change((membership) => give(membership, member, message.gift));
      }
    }),
    progress.onDidChange((membership) => post({ type: "membership", membership })),
    eras.onDidChange(scene),
    onEdit(() => {
      const now = Date.now();
      if (now - lastTyping >= TYPING_GAP_MS) {
        lastTyping = now;
        act("type");
      }
    }),
    onSave(() => act("win")),
    onCleanTask(() => act("win")),
    onCommit(() => act("win")),
    claude.onDidChangeWorking((working) => post({ type: "claude", working })),
  );
}

function resolveStage(extensionUri: vscode.Uri, view: vscode.WebviewView, stage: Stage): void {
  const dist = vscode.Uri.joinPath(extensionUri, "dist");
  const sprites = vscode.Uri.joinPath(extensionUri, "media", "stage");
  const fonts = vscode.Uri.joinPath(extensionUri, "media", "fonts");
  const webview = view.webview;
  webview.options = { enableScripts: true, localResourceRoots: [dist, sprites, fonts] };
  // Listen before the page loads so its first "ready" is heard.
  let feeding: vscode.Disposable | undefined;
  const sync = () => {
    if (view.visible && !feeding) {
      feeding = feedStage(webview, stage);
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
  if (!isOn()) {
    await config().update(ENABLED, true, vscode.ConfigurationTarget.Global);
  }
  await vscode.commands.executeCommand(`${STAGE_VIEW}.focus`);
}

async function toggleStage(): Promise<void> {
  if (isOn()) {
    await config().update(ENABLED, false, vscode.ConfigurationTarget.Global);
  } else {
    await showStage();
  }
}

async function resetProgress(progress: StageProgress): Promise<void> {
  const reset = "Reset";
  const answer = await vscode.window.showWarningMessage("Reset your aespa Buddy progress?", { modal: true, detail: "Your level, streams, every member's gifts and all photocards go back to the start. This cannot be undone." }, reset);
  if (answer === reset && !progress.change(startMembership)) {
    void vscode.window.showErrorMessage("Your progress was not reset: its file cannot be read or written, or a newer version of aespa Buddy saved it.");
  }
}

/** What the rest of the extension may know about the stage. */
export interface StageStatus {
  /** The level, while the stage is on. */
  level(): number | undefined;
  /** Minutes left of the encore, or 0 with none on. */
  encore(): number;
  /** Fires when either may have changed, or the stage was turned on or off. */
  onDidChange: vscode.Event<void>;
}

export function registerStage(context: vscode.ExtensionContext): StageStatus {
  const store = openStageStore(vscode.Uri.joinPath(context.globalStorageUri, "membership.json").fsPath);
  const state = context.globalState;
  const eras = createEraSwitch(state);
  const progress = createStageProgress(store, () => currentScene({ eras, state }));
  const claude = createClaudeFollower(context, progress.creditClaude);
  const changed = new vscode.EventEmitter<void>();
  const follow = () => {
    for (const part of [progress, claude]) {
      if (isOn()) {
        part.start();
      } else {
        part.stop();
      }
    }
  };
  follow();
  context.subscriptions.push(
    eras,
    claude,
    progress,
    changed,
    progress.onDidChange(() => changed.fire()),
    vscode.window.registerWebviewViewProvider(STAGE_VIEW, { resolveWebviewView: (view) => resolveStage(context.extensionUri, view, { eras, progress, claude, state }) }),
    vscode.commands.registerCommand("aespaBuddy.show", showStage),
    vscode.commands.registerCommand("aespaBuddy.toggle", toggleStage),
    vscode.commands.registerCommand("aespaBuddy.resetProgress", () => resetProgress(progress)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(ENABLED)) {
        follow();
        changed.fire();
      }
    }),
  );
  return {
    level: () => (isOn() ? levelAt(progress.membership.earned) : undefined),
    encore: () => encoreMinutes(progress.membership, Date.now()),
    onDidChange: changed.event,
  };
}
