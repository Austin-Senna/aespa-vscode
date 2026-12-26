/** Earns streams from coding and keeps the membership. Listens to the editor only between `start` and `stop`. */
import * as vscode from "vscode";
import { creditMinute, creditWin, startMembership, type Membership } from "../stage/membership.js";
import { isCodingMinute, noteEdit, type Minute } from "../stage/minute.js";
import { onEdit, onWin } from "./activity.js";
import type { StageStore } from "./stageStore.js";

export interface StageProgress extends vscode.Disposable {
  /** As this window last saw it. A fresh one until `start`. */
  readonly membership: Membership;
  readonly onDidChange: vscode.Event<Membership>;
  /** Pick up what other windows have saved. */
  refresh(): void;
  /** Change it, unless the save belongs to a newer version of the extension. Returns whether it could. */
  change(change: (membership: Membership) => Membership): boolean;
  start(): void;
  stop(): void;
}

/** `onStage` says whose card a coding minute counts towards. */
export function createStageProgress(store: StageStore, onStage: () => { crew: string; member: string }): StageProgress {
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

  /** Only the focused window earns, so an edit made for you in another one does not. */
  const earn = () => {
    let minute: Minute | undefined;
    return vscode.Disposable.from(
      onEdit((inserted) => {
        if (!vscode.window.state.focused) {
          return;
        }
        const now = Date.now();
        const next = noteEdit(minute, inserted, now);
        if (next !== minute && isCodingMinute(next)) {
          const { crew, member } = onStage();
          change((current) => creditMinute(current, crew, member, now));
        }
        minute = next;
      }),
      onWin(() => {
        if (vscode.window.state.focused) {
          change((current) => creditWin(current, Date.now()));
        }
      }),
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
