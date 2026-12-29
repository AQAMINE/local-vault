import { storedChoice } from "./stored-choice";

export type Theme = "light" | "dark";
export type ThemeChoice = "auto" | Theme;

const stored = storedChoice<Theme>("local-vault-theme", ["light", "dark"]);

const DAY_STARTS_AT = 7;
const NIGHT_STARTS_AT = 19;

/** Uses the clock of the computer, so it follows the local time zone. */
export function resolveTheme(choice: ThemeChoice, now: Date = new Date()): Theme {
  if (choice !== "auto") return choice;
  const hour = now.getHours();
  return hour >= DAY_STARTS_AT && hour < NIGHT_STARTS_AT ? "light" : "dark";
}

export const loadThemeChoice = (): ThemeChoice => stored.load() ?? "auto";

/** With "auto", nothing is stored. */
export const saveThemeChoice = (choice: ThemeChoice): void =>
  stored.save(choice === "auto" ? null : choice);

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}
