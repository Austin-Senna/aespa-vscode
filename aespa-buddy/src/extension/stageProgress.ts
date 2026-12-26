/** Earns streams from what you do and keeps the membership. Listens to the editor, its terminals, Git and Claude Code only between `start` and `stop`. */
import * as vscode from "vscode";
import { creditEvent, type ClaudeEvent } from "../stage/claude.js";
import { credit, creditCommit, type Deed, type OnStage } from "../stage/earning.js";
import { startMembership, type Membership } from "../stage/membership.js";
import { clockMinute, isCodingMinute, noteEdit, type Minute } from "../stage/minute.js";
import { onCleanTask, onCommand, onEdit, onInteraction, onSave } from "./activity.js";
import { onCommit } from "./git.js";
import type { StageStore } from "./stageStore.js";

/** How often to pick up what other windows saved. Often enough for an encore's countdown too, which moves on without any change to the save. */
const REFRESH_MS = 30_000;

export interface StageProgress extends vscode.Disposable {
  /** As this window last saw it. A fresh one until `start`. */
  readonly membership: Membership;
  readonly onDidChange: vscode.Event<Membership>;
  /** Pick up what other windows have saved. */
  refresh(): void;
  /** Change it, unless the save belongs to a newer version of the extension. Returns whether it could. */
  change(change: (membership: Membership) => Membership): boolean;
  /** Pay for something Claude Code did. Every window may ask, and one of them is paid. */
  creditClaude(event: ClaudeEvent): void;
  start(): void;
  stop(): void;
}

/** `onStage` says whose card a minute counts towards. */
export function createStageProgress(store: StageStore, onStage: () => OnStage): StageProgress {
  const changed = new vscode.EventEmitter<Membership>();
  let membership = startMembership();
  let earning: vscode.Disposable | undefined;

  const show = (next: Membership) => {
    membership = next;
    changed.fire(next);
  };
  const refresh = () => show(store.read());
  const change = (apply: (membership: Membership) => Membership) => {
    const next = store.update(apply);
    if (next) {
      show(next);
    }
    return next !== undefined;
  };
  const pay = (deed: Deed) => change((current) => credit(current, deed, onStage(), Date.now()));
  /** In the editor only the focused window earns, so an edit made for you in another one does not. */
  const payInFocus = (deed: Deed) => {
    if (vscode.window.state.focused) {
      pay(deed);
    }
  };

  const earn = () => {
    let minute: Minute | undefined;
    /** The last minute this window reported as active. Scrolling alone reports many times a second. */
    let active = 0;
    const timer = setInterval(refresh, REFRESH_MS);
    return vscode.Disposable.from(
      { dispose: () => clearInterval(timer) },
      onEdit((inserted) => {
        if (!vscode.window.state.focused) {
          return;
        }
        const next = noteEdit(minute, inserted, Date.now());
        if (next !== minute && isCodingMinute(next)) {
          pay("coding");
        }
        minute = next;
      }),
      onInteraction(() => {
        const now = clockMinute(Date.now());
        if (vscode.window.state.focused && now !== active) {
          active = now;
          pay("active");
        }
      }),
      onSave((written) => {
        if (written) {
          payInFocus("save");
        }
      }),
      onCleanTask(() => payInFocus("task")),
      // These happen in this window's own terminals and repositories, whichever window has the focus.
      onCommand(() => pay("command")),
      onCommit((hash) => change((current) => creditCommit(current, hash, onStage(), Date.now()))),
      vscode.window.onDidChangeWindowState((state) => {
        if (state.focused) {
          refresh();
        }
      }),
    );
  };
  const stop = () => {
    earning?.dispose();
    earning = undefined;
  };

  return {
    get membership() {
      return membership;
    },
    onDidChange: changed.event,
    refresh,
    change,
    creditClaude: (event) => void change((current) => creditEvent(current, event, onStage(), Date.now())),
    start() {
      if (!earning) {
        refresh();
        earning = earn();
      }
    },
    stop,
    dispose() {
      stop();
      changed.dispose();
    },
  };
}
