import { createContext, type ReactNode, use, useLayoutEffect, useState } from "react";
import type { Texts } from "./en";
import { applyLanguage, type Language, loadLanguage, saveLanguage, TEXTS } from "./languages";

interface LanguageControl {
  readonly language: Language;
  readonly choose: (language: Language) => void;
}

/** Without a provider, as in the tests of single components, everything is in English. */
const LanguageContext = createContext<LanguageControl>({
  language: "en",
  choose: () => undefined,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(loadLanguage);

  useLayoutEffect(() => applyLanguage(language), [language]);

  function choose(next: Language) {
    saveLanguage(next);
    setLanguage(next);
  }

  return <LanguageContext value={{ language, choose }}>{children}</LanguageContext>;
}

export const useLanguage = (): LanguageControl => use(LanguageContext);

/** The texts of the interface in the current language. */
export const useTexts = (): Texts => TEXTS[use(LanguageContext).language];
