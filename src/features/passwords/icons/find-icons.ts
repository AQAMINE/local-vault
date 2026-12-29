import { BRAND_ICONS } from "./brand-icons";
import { GENERAL_ICONS } from "./general-icons";
import type { BrandIcon, GeneralIcon } from "./icon.types";

const ICONS_BY_ID: ReadonlyMap<string, BrandIcon | GeneralIcon> = new Map(
  [...BRAND_ICONS, ...GENERAL_ICONS].map((icon) => [icon.id, icon]),
);

/** Undefined for an empty id, and for an icon that this version does not have. */
export const findIcon = (id: string) => ICONS_BY_ID.get(id);

/** Every word must appear in the name or the keywords. Names that start with the text come first. */
function search<T extends BrandIcon | GeneralIcon>(icons: readonly T[], query: string): T[] {
  const text = query.trim().toLowerCase();
  const words = text.split(/\s+/);
  const rank = (icon: T) => (icon.label.toLowerCase().startsWith(text) ? 0 : 1);
  return icons
    .filter((icon) => {
      const searched = `${icon.id} ${icon.label} ${icon.keywords}`.toLowerCase();
      return words.every((word) => searched.includes(word));
    })
    .sort((a, b) => rank(a) - rank(b));
}

export const searchIcons = (query: string) => ({
  brands: search(BRAND_ICONS, query),
  general: search(GENERAL_ICONS, query),
});
