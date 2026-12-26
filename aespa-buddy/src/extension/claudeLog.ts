/** Follows Claude Code's event log. */
import { closeSync, openSync, readSync, statSync } from "node:fs";

const POLL_MS = 500;
const NEWLINE = 0x0a;

/**
 * Call back with each line added to a file from now on. The file may not exist yet, and may be replaced by a new one, which is then read from its start.
 * It polls against its own place in the file: `fs.watchFile` takes its first look later, and would miss a line written before that.
 */
export function followLines(file: string, listener: (line: string) => void): { dispose(): void } {
  let offset = 0;
  let inode = 0;
  /** The start of a line whose end is still to be written. */
  let partial = Buffer.alloc(0);

  const look = () => statSync(file, { throwIfNoEntry: false });

  const read = (length: number): Buffer => {
    const chunk = Buffer.alloc(length);
    const fd = openSync(file, "r");
    try {
      return chunk.subarray(0, readSync(fd, chunk, 0, length, offset));
    } finally {
      closeSync(fd);
    }
  };

  const poll = () => {
    let added: Buffer;
    try {
      const stats = look();
      if (stats?.ino !== inode || stats.size < offset) {
        offset = 0;
        inode = stats?.ino ?? 0;
        partial = Buffer.alloc(0);
      }
      if (!stats || stats.size === offset) {
        return;
      }
      added = read(stats.size - offset);
    } catch {
      // Replaced between the look and the read. The next poll finds the new one.
      return;
    }
    offset += added.length;
    const text = Buffer.concat([partial, added]);
    const end = text.lastIndexOf(NEWLINE) + 1;
    partial = text.subarray(end);
    text.toString("utf8", 0, end).split("\n").filter(Boolean).forEach(listener);
  };

  try {
    const stats = look();
    offset = stats?.size ?? 0;
    inode = stats?.ino ?? 0;
  } catch {
    // Not readable now. It is read from its start if it becomes so.
  }
  const timer = setInterval(poll, POLL_MS);
  timer.unref();
  return { dispose: () => clearInterval(timer) };
}
