import { storedChoice } from "../core/preferences/stored-choice";
import { ar } from "./ar";
import { en, type Texts } from "./en";
import { fr } from "./fr";

export const LANGUAGES = ["en", "fr", "ar"] as const;
export type Language = (typeof LANGUAGES)[number];

export const TEXTS: Readonly<Record<Language, Texts>> = { en, fr, ar };

/** In their own language, so that everybody can find theirs. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = {
  en: "English",
  fr: "Français",
  ar: "العربية",
};

const stored = storedChoice("local-vault-language", LANGUAGES);

/** The chosen language, or else the first one of the browser that exists here. */
export function loadLanguage(preferred: readonly string[] = navigator.languages): Language {
  const chosen = stored.load();
  if (chosen) return chosen;
  for (const tag of preferred) {
    const found = LANGUAGES.find((language) => tag.toLowerCase().split("-")[0] === language);
    if (found) return found;
  }
  return "en";
}

export const saveLanguage = (language: Language): void => stored.save(language);

export function applyLanguage(language: Language): void {
  const root = document.documentElement;
  root.lang = language;
  root.dir = language === "ar" ? "rtl" : "ltr";
}
