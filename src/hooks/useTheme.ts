import { useEffect, useState } from "react";
import {
  applyTheme,
  loadThemeChoice,
  resolveTheme,
  saveThemeChoice,
  type ThemeChoice,
} from "../core/preferences/theme";

export function useTheme() {
  const [choice, setChoice] = useState(loadThemeChoice);
  const [theme, setTheme] = useState(() => resolveTheme(choice));

  useEffect(() => {
    const update = () => setTheme(resolveTheme(choice));
    update();
    if (choice !== "auto") return;
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [choice]);

  useEffect(() => applyTheme(theme), [theme]);

  function choose(next: ThemeChoice) {
    saveThemeChoice(next);
    setChoice(next);
  }

  return { choice, theme, choose };
}

export type ThemeControl = ReturnType<typeof useTheme>;
