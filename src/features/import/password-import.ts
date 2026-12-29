import { MAX_RECORDS } from "../../core/vault/vault-schema";
import type { PasswordRecord } from "../../core/vault/vault.types";
import { guessIcon } from "../passwords/icons/guess-icon";
import type { PasswordInput } from "../passwords/password.types";
import { normalizeUrl, validatePasswordInput } from "../passwords/password.validation";
import { parseCsv } from "./csv";

export const MAX_CSV_BYTES = 10 * 1024 * 1024;

/** The column names of Chrome and Edge, Firefox, and Safari, in small letters. */
const COLUMNS = {
  title: ["name", "title"],
  url: ["url"],
  username: ["username"],
  password: ["password"],
  notes: ["note", "notes"],
} as const;

export interface ImportPreview {
  readonly inputs: readonly PasswordInput[];
  /** Already in the vault, or twice in the file. */
  readonly duplicates: number;
  /** Rows without a password, or with a field that is too long. */
  readonly skipped: number;
}

const fingerprint = ({ url, username, password }: PasswordInput) =>
  JSON.stringify([normalizeUrl(url) ?? "", username.trim(), password]);

function hostOf(url: string): string {
  return url ? new URL(url).hostname.replace(/^www\./, "") : "";
}

/** Returns a message for the user if the file cannot be used. Changes nothing. */
export function readPasswordCsv(
  text: string,
  existing: readonly PasswordRecord[],
): ImportPreview | string {
  const [header, ...rows] = parseCsv(text) ?? [];
  const names = header?.map((name) => name.trim().toLowerCase()) ?? [];
  const find = (candidates: readonly string[]) =>
    names.findIndex((name) => candidates.includes(name));
  const columns = {
    title: find(COLUMNS.title),
    url: find(COLUMNS.url),
    username: find(COLUMNS.username),
    password: find(COLUMNS.password),
    notes: find(COLUMNS.notes),
  };
  if (columns.password < 0 || columns.username < 0 || columns.url < 0) {
    return "This is not a password file from Chrome, Edge, Firefox or Safari.";
  }

  const known = new Set(existing.map(fingerprint));
  const inputs: PasswordInput[] = [];
  let duplicates = 0;
  let skipped = 0;
  for (const row of rows) {
    const read = (column: number) => row[column] ?? "";
    // Addresses of phone apps are not websites, so they are left out.
    const url = normalizeUrl(read(columns.url)) ?? "";
    const username = read(columns.username);
    const input: PasswordInput = {
      title: read(columns.title).trim() || hostOf(url) || username.trim() || "Imported password",
      icon: guessIcon(url),
      url,
      username,
      password: read(columns.password),
      notes: read(columns.notes),
    };
    if (Object.keys(validatePasswordInput(input)).length > 0) skipped++;
    else if (known.has(fingerprint(input))) duplicates++;
    else {
      known.add(fingerprint(input));
      inputs.push(input);
    }
  }
  if (existing.length + inputs.length > MAX_RECORDS) {
    return `A vault can hold ${MAX_RECORDS} passwords. This file has too many.`;
  }
  return { inputs, duplicates, skipped };
}
