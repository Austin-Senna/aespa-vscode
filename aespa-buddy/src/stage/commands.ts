/**
 * Which terminal commands are yours. A task runs its command in a terminal too, and the editor reports that command
 * before it says which process the task runs in, so a command that starts in that gap waits for the answer.
 * Pure, so the ordering is testable.
 */

export interface Commands<Task> {
  taskStarted(task: Task): void;
  /** The task's process is known. A task that runs as a function in the extension host never gets one. */
  taskProcess(task: Task, pid: number): void;
  taskEnded(task: Task): void;
  /** A command started in the terminal with this process id, undefined when the terminal has none. */
  command(pid: number | undefined): void;
}

export function commands<Task>(yours: () => void): Commands<Task> {
  /** Tasks whose process is not known yet. */
  const starting = new Set<Task>();
  /** Every process a task has run in. Kept, because a quick task can end before its command is looked up. */
  const taskPids = new Set<number>();
  /** Commands that started while a task was starting. */
  let waiting: number[] = [];

  const settle = (task: Task) => {
    starting.delete(task);
    if (starting.size === 0) {
      const held = waiting;
      waiting = [];
      held.filter((pid) => !taskPids.has(pid)).forEach(yours);
    }
  };

  return {
    taskStarted: (task) => void starting.add(task),
    taskProcess(task, pid) {
      taskPids.add(pid);
      settle(task);
    },
    taskEnded: settle,
    command(pid) {
      if (pid === undefined) {
        yours();
      } else if (taskPids.has(pid)) {
        // The task's own command.
      } else if (starting.size > 0) {
        waiting.push(pid);
      } else {
        yours();
      }
    },
  };
}
