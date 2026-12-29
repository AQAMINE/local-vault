import { BRAND_ICONS } from "./brand-icons";
import type { Language } from "../../../i18n/languages";
import { GENERAL_ICONS } from "./general-icons";
import { ICON_NAMES } from "./icon-names";
import type { BrandIcon, GeneralIcon } from "./icon.types";

const ICONS_BY_ID: ReadonlyMap<string, BrandIcon | GeneralIcon> = new Map(
  [...BRAND_ICONS, ...GENERAL_ICONS].map((icon) => [icon.id, icon]),
);

/** Undefined for an empty id, and for an icon that this version does not have. */
export const findIcon = (id: string) => ICONS_BY_ID.get(id);

/** Brands keep their name in every language. */
export const iconName = ({ id, label }: BrandIcon | GeneralIcon, language: Language): string =>
  (language === "en" ? undefined : ICON_NAMES[id]?.[language].name) ?? label;

/**
 * Every word must appear in the name or the keywords, in the chosen language or
 * in English. Names that start with the text come first.
 */
function search<T extends BrandIcon | GeneralIcon>(
  icons: readonly T[],
  query: string,
  language: Language,
): T[] {
  const text = query.trim().toLowerCase();
  const words = text.split(/\s+/);
  const rank = (icon: T) => (iconName(icon, language).toLowerCase().startsWith(text) ? 0 : 1);
  return icons
    .filter((icon) => {
      const local = language === "en" ? undefined : ICON_NAMES[icon.id]?.[language];
      const searched = [icon.id, icon.label, icon.keywords, local?.name, local?.keywords]
        .join(" ")
        .toLowerCase();
      return words.every((word) => searched.includes(word));
    })
    .sort((a, b) => rank(a) - rank(b));
}

export const searchIcons = (query: string, language: Language) => ({
  brands: search(BRAND_ICONS, query, language),
  general: search(GENERAL_ICONS, query, language),
});
