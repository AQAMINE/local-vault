import { BRAND_ICONS } from "./brand-icons";

const BRAND_IDS: ReadonlySet<string> = new Set(BRAND_ICONS.map(({ id }) => id));

const HOSTS: ReadonlyMap<string, string> = new Map([
  ["mail.google.com", "gmail"],
  ["drive.google.com", "googledrive"],
  ["photos.google.com", "googlephotos"],
]);

/** Names whose icon has another id, or that have no logo here. */
const NAMES: ReadonlyMap<string, string> = new Map([
  ["twitter", "x"],
  ["booking", "bookingdotcom"],
  ["proton", "protonmail"],
  ["amazon", "shopping-cart"],
  ["live", "mail"],
  ["outlook", "mail"],
  ["yahoo", "mail"],
  ["linkedin", "briefcase"],
  ["slack", "message-circle"],
  ["disneyplus", "tv"],
  ["primevideo", "film"],
]);

/**
 * Finds an icon from the address alone, on this computer. Only the name just
 * before the ending counts: github.com matches, github.example.com does not.
 */
export function guessIcon(url: string): string {
  if (!url) return "";
  const { hostname } = new URL(url);
  const host = HOSTS.get(hostname);
  if (host) return host;
  const parts = hostname.split(".");
  // For endings with two parts, such as co.uk and com.br.
  const hasLongEnding = parts.length > 2 && /^(co|com|net|org|gov|ac)$/.test(parts.at(-2)!);
  const name = parts.at(hasLongEnding ? -3 : -2) ?? "";
  return NAMES.get(name) ?? (BRAND_IDS.has(name) ? name : "");
}
