/** The era controls on the stage page. Kept apart from the scene so the page bundle carries only this. No vscode or DOM imports here. */

/** How the stage page asks for another era, one step either way or from the list of them all, and the command that does it. */
export const ERA_COMMANDS = { previous: "aespa.previousEra", next: "aespa.nextEra", choose: "aespa.chooseEra" } as const;
export type EraMove = keyof typeof ERA_COMMANDS;

export function isEraMove(value: unknown): value is EraMove {
  return typeof value === "string" && Object.hasOwn(ERA_COMMANDS, value);
}
