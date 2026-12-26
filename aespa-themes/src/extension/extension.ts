/**
 * Runtime: a status bar item and commands that apply an era's color theme
 * and icon theme together, plus optional two-way sync when either one changes.
 * The optional stage view lives in stage.ts.
 */
import * as vscode from "vscode";
import { ERA_THEMES, eraForColorTheme, eraForIconTheme, iconThemeAfterToggle, randomEra, repairedColorTheme, stageText, statusText, stepEra, syncTarget, type EraThemeIds, type ThemeSetting } from "./eras.js";
import { registerStage } from "./stage.js";

const COLOR_THEME = "workbench.colorTheme";
const ICON_THEME = "workbench.iconTheme";
const FILE_ICONS = "aespa.fileIcons";
/** globalState key: the icon theme that was active before an era's icons replaced it. */
const PREVIOUS_ICON_THEME = "previousIconTheme";

function config(): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration();
}

function currentColorTheme(): string | undefined {
  return config().get<string>(COLOR_THEME);
}

function currentIconTheme(): string | undefined {
  return config().get<string>(ICON_THEME);
}

/** Whether the extension may set file icons at all (`aespa.fileIcons`). */
function fileIconsEnabled(): boolean {
  return config().get<boolean>(FILE_ICONS, true);
}

/**
 * Set the file icon theme to an era's, remembering the icon theme it replaces
 * so turning file icons off can hand it back.
 */
async function setEraIcons(state: vscode.Memento, iconTheme: string): Promise<void> {
  const current = currentIconTheme();
  if (!eraForIconTheme(current)) {
    await state.update(PREVIOUS_ICON_THEME, current);
  }
  await config().update(ICON_THEME, iconTheme, vscode.ConfigurationTarget.Global);
}

async function applyEra(state: vscode.Memento, era: EraThemeIds): Promise<void> {
  await config().update(COLOR_THEME, era.colorTheme, vscode.ConfigurationTarget.Global);
  if (fileIconsEnabled()) {
    await setEraIcons(state, era.iconTheme);
  }
}

/** Put era icons in place or take them away after `aespa.fileIcons` changed. */
async function applyFileIconsSetting(state: vscode.Memento): Promise<void> {
  const target = iconThemeAfterToggle(fileIconsEnabled(), currentColorTheme(), currentIconTheme(), state.get<string>(PREVIOUS_ICON_THEME));
  if (!target) {
    return;
  }
  if (fileIconsEnabled() && target.value) {
    await setEraIcons(state, target.value);
  } else {
    await config().update(ICON_THEME, target.value, vscode.ConfigurationTarget.Global);
  }
}

/**
 * Earlier versions wrote an era's label into `workbench.colorTheme`. VS Code
 * matches that setting by id, so the label left the default theme showing.
 * Rewrite it to the id. Returns true when it wrote, since that write fires
 * another configuration change that does the rest.
 */
async function repairColorTheme(): Promise<boolean> {
  const id = repairedColorTheme(currentColorTheme());
  if (!id) {
    return false;
  }
  await config().update(COLOR_THEME, id, vscode.ConfigurationTarget.Global);
  return true;
}

/** Bring the other theme setting in line after `changed` moved to or from an era. */
async function syncThemes(state: vscode.Memento, changed: ThemeSetting): Promise<void> {
  if (!fileIconsEnabled() || !config().get<boolean>("aespa.syncIconTheme", true)) {
    return;
  }
  const target = syncTarget(changed, currentColorTheme(), currentIconTheme());
  if (!target) {
    return;
  }
  if (target.setting === "icon") {
    await setEraIcons(state, target.value);
  } else {
    await config().update(COLOR_THEME, target.value, vscode.ConfigurationTarget.Global);
  }
}

async function chooseEra(state: vscode.Memento): Promise<void> {
  const current = eraForColorTheme(currentColorTheme());
  const items = ERA_THEMES.map((era) => ({
    label: `${era === current ? "$(check) " : ""}${era.label}`,
    description: `${era.year} · ${era.type}`,
    era,
  }));
  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: fileIconsEnabled() ? "Pick an aespa era (sets color theme and file icons)" : "Pick an aespa era (sets color theme)",
    matchOnDescription: true,
  });
  if (picked) {
    await applyEra(state, picked.era);
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const state = context.globalState;
  const status = vscode.window.createStatusBarItem("aespa.era", vscode.StatusBarAlignment.Right, 10);
  status.name = "aespa era";
  status.command = "aespa.chooseEra";

  const stage = registerStage(context);
  const stageButton = vscode.window.createStatusBarItem("aespa.stage", vscode.StatusBarAlignment.Right, 9);
  stageButton.name = "aespa stage";
  stageButton.command = "aespa.showStage";
  stageButton.tooltip = "Show the stage";

  const refreshStatus = () => {
    if (!config().get<boolean>("aespa.statusBar", true)) {
      status.hide();
      stageButton.hide();
      return;
    }
    const era = eraForColorTheme(currentColorTheme());
    status.text = statusText(era);
    status.tooltip = era ? `${era.label} (${era.year}). Click to switch era.` : "Pick an aespa era";
    status.show();
    const level = stage.level();
    if (level === undefined) {
      stageButton.hide();
    } else {
      stageButton.text = stageText(level);
      stageButton.show();
    }
  };

  context.subscriptions.push(
    status,
    stageButton,
    stage.onDidChange(refreshStatus),
    vscode.commands.registerCommand("aespa.chooseEra", () => chooseEra(state)),
    vscode.commands.registerCommand("aespa.nextEra", () => applyEra(state, stepEra(currentColorTheme(), 1))),
    vscode.commands.registerCommand("aespa.previousEra", () => applyEra(state, stepEra(currentColorTheme(), -1))),
    vscode.commands.registerCommand("aespa.randomEra", () => applyEra(state, randomEra(currentColorTheme()))),
    vscode.commands.registerCommand("aespa.toggleFileIcons", () => config().update(FILE_ICONS, !fileIconsEnabled(), vscode.ConfigurationTarget.Global)),
    vscode.workspace.onDidChangeConfiguration(async (e) => {
      if (e.affectsConfiguration(COLOR_THEME)) {
        if (!(await repairColorTheme())) {
          await syncThemes(state, "color");
        }
      } else if (e.affectsConfiguration(ICON_THEME)) {
        await syncThemes(state, "icon");
      }
      if (e.affectsConfiguration(FILE_ICONS)) {
        await applyFileIconsSetting(state);
      }
      if (e.affectsConfiguration(COLOR_THEME) || e.affectsConfiguration("aespa.statusBar")) {
        refreshStatus();
      }
    }),
  );

  refreshStatus();
  // Fix a label left by an earlier version; otherwise an era color theme brings
  // its icons along (unless aespa.fileIcons or aespa.syncIconTheme is off).
  void repairColorTheme().then((wrote) => (wrote ? undefined : syncThemes(state, "color")));
}

export function deactivate(): void {}
