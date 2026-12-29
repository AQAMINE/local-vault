import { MAX_TAG_CHARS, MAX_TAGS } from "../../core/vault/vault-schema";
import type { VaultPayload } from "../../core/vault/vault.types";

interface Tagged {
  readonly tags: readonly string[];
  readonly favorite?: boolean;
}

/** Which records a list shows. */
export type ListFilter = "all" | "favorites" | `tag:${string}`;

const isSame = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const sortTags = (tags: Iterable<string>) => [...tags].sort((a, b) => a.localeCompare(b));

/** Every tag of these records once, in alphabetical order. */
export const listTags = (records: readonly Tagged[]): string[] =>
  sortTags(new Set(records.flatMap(({ tags }) => tags)));

/** The trash does not count. */
export const listVaultTags = (payload: VaultPayload): string[] =>
  listTags([...payload.passwords, ...payload.creditCards, ...payload.secureNotes]);

/**
 * Adds what was typed, which may be several tags with commas between them. A
 * known tag keeps its spelling, so "work" and "Work" never become two tags.
 */
export function addTags(
  tags: readonly string[],
  typed: string,
  known: readonly string[] = [],
): string[] {
  const result = [...tags];
  for (const part of typed.split(/[,،]/)) {
    const text = part.trim().replace(/\s+/g, " ").slice(0, MAX_TAG_CHARS).trim();
    const tag = known.find((one) => isSame(one, text)) ?? text;
    if (tag && result.length < MAX_TAGS && !result.some((one) => isSame(one, tag))) {
      result.push(tag);
    }
  }
  return result;
}

/** The known tags first, then the general ones, without the tags that the record has. */
export function suggestTags(
  tags: readonly string[],
  known: readonly string[],
  general: readonly string[],
): string[] {
  if (tags.length >= MAX_TAGS) return [];
  const result: string[] = [];
  for (const tag of [...known, ...general]) {
    if (![...tags, ...result].some((one) => isSame(one, tag))) result.push(tag);
  }
  return result;
}

/** Falls back to "all" when the last record with a tag is gone. */
export function usableFilter(filter: ListFilter, records: readonly Tagged[]): ListFilter {
  if (!filter.startsWith("tag:")) return filter;
  return records.some((record) => matchesFilter(record, filter)) ? filter : "all";
}

export function matchesFilter({ tags, favorite }: Tagged, filter: ListFilter): boolean {
  if (filter === "all") return true;
  return filter === "favorites" ? favorite === true : tags.includes(filter.slice("tag:".length));
}
