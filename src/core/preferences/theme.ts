export type ThemeChoice = "auto" | "light" | "dark";
export type Theme = "light" | "dark";

/**
 * The only thing this application keeps in browser storage. It says "light" or
 * "dark" and nothing about the vault. With "auto", nothing is stored.
 */
const STORAGE_KEY = "local-vault-theme";

const DAY_STARTS_AT = 7;
const NIGHT_STARTS_AT = 19;

/** Uses the clock of the computer, so it follows the local time zone. */
export function resolveTheme(choice: ThemeChoice, now: Date = new Date()): Theme {
  if (choice !== "auto") return choice;
  const hour = now.getHours();
  return hour >= DAY_STARTS_AT && hour < NIGHT_STARTS_AT ? "light" : "dark";
}

export function loadThemeChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "auto";
  } catch {
    return "auto";
  }
}

export function saveThemeChoice(choice: ThemeChoice): void {
  try {
    if (choice === "auto") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage can be blocked. The choice then lasts until the page is closed.
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}
