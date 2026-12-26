/** The status bar button that opens the stage: the level, with the minutes left of an encore while there is one. Uses codicon syntax. */
export function statusText(level: number, encore: number): string {
  return `$(sparkle) LV ${level}${encore > 0 ? ` $(flame) ${encore}m` : ""}`;
}
