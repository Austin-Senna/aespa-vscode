/** The era controls on the stage page. Kept apart from the scene so the page bundle carries only this. No vscode or DOM imports here. */

/** How to ask for another era, one step either way or from the list of them all, and the command that does it. */
export const ERA_COMMANDS = { previous: "aespaBuddy.previousEra", next: "aespaBuddy.nextEra", choose: "aespaBuddy.chooseEra" } as const;
export type EraMove = keyof typeof ERA_COMMANDS;

/** The commands of aespa Themes that do the same to the color theme. */
export const THEME_COMMANDS: Readonly<Record<EraMove, string>> = { previous: "aespa.previousEra", next: "aespa.nextEra", choose: "aespa.chooseEra" };

export const ERA_MOVES = Object.keys(ERA_COMMANDS) as EraMove[];

export function isEraMove(value: unknown): value is EraMove {
  return typeof value === "string" && Object.hasOwn(ERA_COMMANDS, value);
}
