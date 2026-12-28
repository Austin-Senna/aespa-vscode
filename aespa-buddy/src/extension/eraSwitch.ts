/** Keeps track of the era on stage, and changes it: through aespa Themes while the stage follows the color theme, else on the stage alone. */
import * as vscode from "vscode";
import { ERAS, stageEra, stepEra, type StageEra } from "../stage/eras.js";
import { ERA_COMMANDS, ERA_MOVES, THEME_COMMANDS, type EraMove } from "../stage/moves.js";

const FOLLOW_THEME = "aespaBuddy.followTheme";
const COLOR_THEME = "workbench.colorTheme";
const THEMES_EXTENSION = "AustinSenna.aespa-themes";
/** globalState key: the era last picked for the stage itself. */
const STAGE_ERA = "stageEra";

export interface EraSwitch extends vscode.Disposable {
  readonly current: StageEra;
  /** Fires when the era on stage may have changed. */
  readonly onDidChange: vscode.Event<void>;
  move(go: EraMove): Promise<void>;
}

export function createEraSwitch(state: vscode.Memento): EraSwitch {
  const changed = new vscode.EventEmitter<void>();
  const current = () => {
    const config = vscode.workspace.getConfiguration();
    return stageEra({
      followTheme: config.get<boolean>(FOLLOW_THEME, true),
      hasThemes: vscode.extensions.getExtension(THEMES_EXTENSION) !== undefined,
      colorTheme: config.get<string>(COLOR_THEME),
      saved: state.get(STAGE_ERA),
    });
  };
  const choose = async () => {
    const { era: shown } = current();
    const items = ERAS.map((era) => ({ label: `${era === shown ? "$(check) " : ""}${era.title}`, description: String(era.year), era }));
    const picked = await vscode.window.showQuickPick(items, { placeHolder: "Pick an era for the stage", matchOnDescription: true });
    return picked?.era;
  };
  const move = async (go: EraMove) => {
    const { era, followed } = current();
    if (followed) {
      await vscode.commands.executeCommand(THEME_COMMANDS[go]);
      return;
    }
    const next = go === "choose" ? await choose() : stepEra(era, go);
    if (next) {
      await state.update(STAGE_ERA, next.slug);
      changed.fire();
    }
  };
  const listening = vscode.Disposable.from(
    ...ERA_MOVES.map((go) => vscode.commands.registerCommand(ERA_COMMANDS[go], () => move(go))),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(COLOR_THEME) || e.affectsConfiguration(FOLLOW_THEME)) {
        changed.fire();
      }
    }),
    // aespa Themes may have been installed, removed or turned off.
    vscode.extensions.onDidChange(() => changed.fire()),
  );
  return {
    get current() {
      return current();
    },
    onDidChange: changed.event,
    move,
    dispose() {
      listening.dispose();
      changed.dispose();
    },
  };
}
