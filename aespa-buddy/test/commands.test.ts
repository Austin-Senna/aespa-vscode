import { describe, expect, it, vi } from "vitest";
import { commands } from "../src/stage/commands.js";

describe("telling your commands from a task's", () => {
  it("counts a command when no task is around, and one in a terminal with no process id", () => {
    const yours = vi.fn();
    const mine = commands<string>(yours);
    mine.command(1);
    mine.command(undefined);
    expect(yours).toHaveBeenCalledTimes(2);
  });

  it("leaves out the task's own command, whichever of the two the editor reports first", () => {
    const yours = vi.fn();
    const mine = commands<string>(yours);
    mine.taskStarted("build");
    mine.command(7);
    mine.taskProcess("build", 7);
    mine.taskEnded("build");
    mine.taskStarted("test");
    mine.taskProcess("test", 8);
    mine.command(8);
    mine.taskEnded("test");
    // After the task has ended too: a quick one can finish before its command is looked up.
    mine.command(8);
    expect(yours).not.toHaveBeenCalled();
  });

  it("holds your command while a task is starting, then counts it", () => {
    const yours = vi.fn();
    const mine = commands<string>(yours);
    mine.taskStarted("build");
    mine.taskStarted("watch");
    mine.command(1);
    mine.taskProcess("build", 7);
    expect(yours).not.toHaveBeenCalled();
    mine.taskProcess("watch", 8);
    expect(yours).toHaveBeenCalledTimes(1);
    // A long task that is running holds nothing up.
    mine.command(1);
    expect(yours).toHaveBeenCalledTimes(2);
  });

  it("stops waiting for a task that ends without a process", () => {
    const yours = vi.fn();
    const mine = commands<string>(yours);
    mine.taskStarted("custom");
    mine.command(1);
    mine.taskEnded("custom");
    expect(yours).toHaveBeenCalledTimes(1);
  });
});
