/** Notices commits through VS Code's own Git extension. */
import * as vscode from "vscode";

/** The part of the Git extension's API used here (extensions/git/src/api/git.d.ts in microsoft/vscode). */
interface Repository {
  readonly state: {
    readonly HEAD: { readonly name?: string; readonly commit?: string } | undefined;
    readonly onDidChange: vscode.Event<void>;
  };
  getCommit(ref: string): Promise<{ readonly parents: readonly string[] }>;
}

interface GitExtension {
  getAPI(version: 1): { readonly repositories: readonly Repository[]; readonly onDidOpenRepository: vscode.Event<Repository> };
}

/**
 * Call back with the hash when a branch moves on by one new commit in a repository open in this window.
 * Switching branch and resetting move it too, but not to a child of where it was. A pull that brings exactly one commit looks the same as a commit made here.
 */
function watchRepository(repository: Repository, listener: (hash: string) => void): vscode.Disposable {
  const look = () => ({ branch: repository.state.HEAD?.name, commit: repository.state.HEAD?.commit });
  let last = look();
  return repository.state.onDidChange(async () => {
    const before = last;
    const { branch, commit } = (last = look());
    if (!commit || !before.commit || commit === before.commit || branch !== before.branch) {
      return;
    }
    try {
      const { parents } = await repository.getCommit(commit);
      if (parents[0] === before.commit) {
        listener(commit);
      }
    } catch {
      // An amend can take the commit away before it is looked up. Then there is nothing to report.
    }
  });
}

export function onCommit(listener: (hash: string) => void): vscode.Disposable {
  const watching: vscode.Disposable[] = [];
  let stopped = false;
  const report = (hash: string) => {
    if (!stopped) {
      listener(hash);
    }
  };
  const start = async () => {
    const extension = vscode.extensions.getExtension<GitExtension>("vscode.git");
    const git = await extension?.activate();
    if (!git || stopped) {
      return;
    }
    const api = git.getAPI(1);
    const watch = (repository: Repository) => watching.push(watchRepository(repository, report));
    api.repositories.forEach(watch);
    watching.push(api.onDidOpenRepository(watch));
  };
  // With Git turned off in the settings it has no API to give, and there are no commits to see.
  start().catch(() => undefined);
  return {
    dispose() {
      stopped = true;
      watching.forEach((one) => one.dispose());
    },
  };
}
