import { MAX_RECORDS } from "../../core/vault/vault-schema";
import type { PasswordRecord, VaultPayload } from "../../core/vault/vault.types";
import { guessIcon } from "../passwords/icons/guess-icon";
import type { PasswordInput } from "../passwords/password.types";
import { normalizeUrl, validatePasswordInput } from "../passwords/password.validation";
import { addPasswords, replacePasswords } from "../passwords/services/password.service";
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

/** Another version of the account of a row, to compare it with. */
export interface OtherVersion {
  readonly source: "vault" | "file";
  readonly entry: Pick<PasswordInput, "title" | "url" | "username" | "password">;
  /** Null for the file, which has no dates. */
  readonly changedAt: string | null;
}

export interface ImportRow {
  readonly id: number;
  readonly input: PasswordInput;
  /** Rows with the same text are the same account. */
  readonly account: string;
  /**
   * - new: the account is not in the vault
   * - choice: also not in the vault, but the file has it more than once
   * - different: the vault has this account with another password
   * - same: the vault has this account with this password
   */
  readonly status: "new" | "choice" | "different" | "same";
  readonly others: readonly OtherVersion[];
  /** The id of the record of the same account in the vault. Null for "new" and "choice". */
  readonly replaces: string | null;
}

export interface ImportPreview {
  /** The duplicates that need a look come first, and the ones with nothing to import last. */
  readonly rows: readonly ImportRow[];
  /** Exact copies of an earlier row of the file. */
  readonly duplicates: number;
  /** Rows without a password, or with a field that is too long. */
  readonly skipped: number;
}

/**
 * The website without "www." and the username, both in small letters. Entries
 * without a website, such as phone apps, use the title. Without a username, two
 * entries are only the same if the password is too.
 */
function accountOf({ title, url, username, password }: OtherVersion["entry"]): string {
  const address = normalizeUrl(url);
  const site = address ? new URL(address).host.replace(/^www\./, "") : title.trim().toLowerCase();
  const name = username.trim().toLowerCase();
  return JSON.stringify([address !== null, site, name, name ? "" : password]);
}

function hostOf(url: string): string {
  return url ? new URL(url).hostname.replace(/^www\./, "") : "";
}

export type ImportProblem = "notPasswordFile" | "tooMany";

/** Returns a code if the file cannot be used. Changes nothing. */
export function readPasswordCsv(
  text: string,
  existing: readonly PasswordRecord[],
): ImportPreview | ImportProblem {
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
    return "notPasswordFile";
  }

  const inVault = new Map<string, PasswordRecord[]>();
  for (const record of existing) {
    const account = accountOf(record);
    inVault.set(account, [...(inVault.get(account) ?? []), record]);
  }
  const inFile = new Map<string, PasswordInput[]>();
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
      tags: [],
    };
    if (Object.keys(validatePasswordInput(input)).length > 0) {
      skipped++;
      continue;
    }
    const account = accountOf(input);
    const earlier = inFile.get(account) ?? [];
    if (earlier.some(({ password }) => password === input.password)) duplicates++;
    else inFile.set(account, [...earlier, input]);
  }

  const found = [...inFile].flatMap(([account, inputs]) =>
    inputs.map((input) => ({ input, account, ...compare(input, inputs, inVault.get(account)) })),
  );
  if (found.length > MAX_RECORDS) return "tooMany";
  const order = { choice: 0, different: 1, new: 2, same: 3 };
  found.sort(
    (a, b) =>
      order[a.status] - order[b.status] ||
      a.input.title.localeCompare(b.input.title) ||
      a.account.localeCompare(b.account),
  );
  return { rows: found.map((row, id) => ({ ...row, id })), duplicates, skipped };
}

/** Compares a row with the same account in the file and in the vault. */
function compare(
  input: PasswordInput,
  inputs: readonly PasswordInput[],
  records: readonly PasswordRecord[] = [],
): Pick<ImportRow, "status" | "others" | "replaces"> {
  const fromFile = inputs
    .filter((one) => one !== input)
    .map((entry): OtherVersion => ({ source: "file", entry, changedAt: null }));
  // The last changed one first, because it is the one that is most likely in use.
  const newest = [...records].sort((a, b) =>
    b.passwordChangedAt.localeCompare(a.passwordChangedAt),
  );
  const fromVault = newest.map((entry): OtherVersion => ({
    source: "vault",
    entry,
    changedAt: entry.passwordChangedAt,
  }));
  const others = [...fromVault, ...fromFile];
  const same = newest.find(({ password }) => password === input.password);
  if (same) return { status: "same", others, replaces: same.id };
  if (newest[0]) return { status: "different", others, replaces: newest[0].id };
  return { status: fromFile.length > 0 ? "choice" : "new", others, replaces: null };
}

/**
 * The rows that one click on many of them is about. Identical ones only count if
 * nothing else is shown, because importing them changes nothing or adds a copy.
 */
export function mainRows(rows: readonly ImportRow[]): readonly ImportRow[] {
  const changing = rows.filter(({ status }) => status !== "same");
  return changing.length > 0 ? changing : rows;
}

/** Selects these rows too, but only one for each account. */
export function selectRows(
  selected: readonly ImportRow[],
  added: readonly ImportRow[],
): ImportRow[] {
  const accounts = new Set(selected.map(({ account }) => account));
  const result = [...selected];
  for (const row of added) {
    if (accounts.has(row.account)) continue;
    accounts.add(row.account);
    result.push(row);
  }
  return result;
}

/** Several versions of one account can be selected by hand, if that is what somebody wants. */
export function toggleRow(selected: readonly ImportRow[], row: ImportRow): ImportRow[] {
  return selected.includes(row) ? selected.filter((one) => one !== row) : [...selected, row];
}

/** What to do with an account that the vault already has. */
export type Answer = "replace" | "keepBoth" | "skip";

export interface ImportPlan {
  readonly added: readonly PasswordInput[];
  /** New passwords for the records of the vault, by their id. */
  readonly replaced: readonly (readonly [id: string, password: string])[];
}

/** Follows the order of the list. A duplicate without an answer is left out. */
export function planImport(
  selected: readonly ImportRow[],
  answers: ReadonlyMap<ImportRow, Answer>,
): ImportPlan {
  const added: PasswordInput[] = [];
  const replaced: [string, string][] = [];
  for (const row of [...selected].sort((a, b) => a.id - b.id)) {
    const answer = row.replaces === null ? "keepBoth" : answers.get(row);
    if (answer === "keepBoth") added.push(row.input);
    if (answer === "replace" && row.replaces) replaced.push([row.replaces, row.input.password]);
  }
  return { added, replaced };
}

export function applyImport({ added, replaced }: ImportPlan) {
  const add = addPasswords(added);
  const replace = replacePasswords(replaced);
  return (payload: VaultPayload): VaultPayload => replace(add(payload));
}

/** Searches the title, the website and the username, not the password. */
export function findRows(rows: readonly ImportRow[], query: string): ImportRow[] {
  const text = query.trim().toLowerCase();
  return rows.filter(({ input }) =>
    [input.title, input.url, input.username].some((field) => field.toLowerCase().includes(text)),
  );
}
