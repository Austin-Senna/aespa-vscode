/** Adds this extension's hooks to Claude Code's settings and takes them out again, leaving everything else as it was. Pure. */

/** The Claude Code events claude-hook/hook.py understands. */
export const HOOK_EVENTS = ["UserPromptSubmit", "PreToolUse", "PostToolUse", "PostToolUseFailure", "Notification", "Stop", "StopFailure", "SessionEnd"] as const;

/**
 * Runs the installed script. `$HOME` rather than the path itself keeps settings that are shared between machines portable.
 * -I ignores PYTHON* variables and the user's own packages, so nothing can put code into the hook; -S starts faster.
 */
export const HOOK_COMMAND = 'python3 -I -S "$HOME/.claude/aespa-buddy/hook.py"';

/** Any way of running the installed script, so a command an earlier version wrote is still known as ours. */
const OURS = /\.claude\/aespa-buddy\/hook\.py/;

interface HookGroup {
  hooks?: unknown[];
  [key: string]: unknown;
}

export interface ClaudeSettings {
  hooks?: Record<string, HookGroup[]>;
  [key: string]: unknown;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGroup(value: unknown): value is HookGroup {
  return isObject(value) && (value.hooks === undefined || Array.isArray(value.hooks));
}

/** Whether these are settings whose hooks are laid out as expected. Any others must be left alone. */
export function isClaudeSettings(raw: unknown): raw is ClaudeSettings {
  return isObject(raw) && (raw.hooks === undefined || (isObject(raw.hooks) && Object.values(raw.hooks).every((groups) => Array.isArray(groups) && groups.every(isGroup))));
}

function ourCommand(hook: unknown): string | undefined {
  return isObject(hook) && typeof hook.command === "string" && OURS.test(hook.command) ? hook.command : undefined;
}

/** `connected` means every event runs exactly the current command, once. Any other mix with ours among them is `outdated`. */
export function hookState(settings: ClaudeSettings): "connected" | "outdated" | "missing" {
  const ours = Object.fromEntries(Object.entries(settings.hooks ?? {}).map(([event, groups]) => [event, groups.flatMap((group) => group.hooks ?? []).flatMap((hook) => ourCommand(hook) ?? [])]));
  if (Object.values(ours).every((commands) => commands.length === 0)) {
    return "missing";
  }
  return HOOK_EVENTS.every((event) => ours[event]?.length === 1 && ours[event][0] === HOOK_COMMAND) ? "connected" : "outdated";
}

/** The settings with our hooks taken out. A group, event or hooks table goes too when ours were all it held. */
export function withoutHooks(settings: ClaudeSettings): ClaudeSettings {
  if (hookState(settings) === "missing") {
    return settings;
  }
  const kept: Record<string, HookGroup[]> = {};
  for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
    const left = groups.flatMap((group) => {
      const hooks = (group.hooks ?? []).filter((hook) => ourCommand(hook) === undefined);
      const had = group.hooks?.length ?? 0;
      return hooks.length === had ? [group] : hooks.length > 0 ? [{ ...group, hooks }] : [];
    });
    if (left.length > 0 || groups.length === 0) {
      kept[event] = left;
    }
  }
  const result: ClaudeSettings = { ...settings, hooks: kept };
  if (Object.keys(kept).length === 0) {
    delete result.hooks;
  }
  return result;
}

/** The settings with one hook of ours for each event, in place of any there were. They run in the background, so Claude never waits for them. */
export function withHooks(settings: ClaudeSettings): ClaudeSettings {
  const clean = withoutHooks(settings);
  const hooks = { ...clean.hooks };
  for (const event of HOOK_EVENTS) {
    hooks[event] = [...(hooks[event] ?? []), { hooks: [{ type: "command", command: HOOK_COMMAND, async: true }] }];
  }
  return { ...clean, hooks };
}
