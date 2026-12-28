/**
 * The membership lives in one small JSON file shared by every VS Code window. Each change re-reads it first
 * and replaces it in one step, so a window that has been idle cannot overwrite what another one earned.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { isNewerSave, parseMembership, startMembership, type Membership } from "../stage/membership.js";

export interface StageStore {
  read(): Membership;
  /**
   * Apply a change to what is on disk now and save the result, unless the change returned what it was given.
   * Returns undefined, with nothing changed, when the file is not this version's to write or could not be written.
   */
  update(change: (membership: Membership) => Membership): Membership | undefined;
}

/** What the file holds: a save, nothing yet, something unreadable, or a save to leave alone. */
type Contents = { kind: "save"; membership: Membership } | { kind: "missing" | "corrupt" | "off limits" };

function readContents(file: string): Contents {
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch (error) {
    // Any other failure may be passing, so it must not start the membership over.
    return { kind: (error as NodeJS.ErrnoException).code === "ENOENT" ? "missing" : "off limits" };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { kind: "corrupt" };
  }
  if (isNewerSave(raw)) {
    return { kind: "off limits" };
  }
  const membership = parseMembership(raw);
  return membership ? { kind: "save", membership } : { kind: "corrupt" };
}

export function openStageStore(file: string): StageStore {
  /** The last state this window saw, shown while the file is off limits. */
  let last = startMembership();
  return {
    read() {
      const contents = readContents(file);
      if (contents.kind !== "off limits") {
        last = contents.kind === "save" ? contents.membership : startMembership();
      }
      return last;
    },
    update(change) {
      const contents = readContents(file);
      if (contents.kind === "off limits") {
        return undefined;
      }
      const before = contents.kind === "save" ? contents.membership : startMembership();
      const after = change(before);
      if (after !== before) {
        try {
          mkdirSync(dirname(file), { recursive: true });
          if (contents.kind === "corrupt") {
            // Keep it to look at, rather than write over it.
            renameSync(file, `${file}.unreadable`);
          }
          const temp = `${file}.${process.pid}.tmp`;
          writeFileSync(temp, JSON.stringify(after));
          renameSync(temp, file);
        } catch {
          // A full disk or a folder that cannot be written: what was earned is not shown as saved.
          return undefined;
        }
      }
      last = after;
      return after;
    },
  };
}
