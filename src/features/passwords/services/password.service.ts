import { MAX_OLD_PASSWORDS } from "../../../core/vault/vault-schema";
import type { OldPassword, PasswordRecord, VaultPayload } from "../../../core/vault/vault.types";
import { type ListFilter, matchesFilter } from "../../tags/tags";
import type { PasswordInput } from "../password.types";
import { normalizeUrl } from "../password.validation";

type Change = (payload: VaultPayload) => VaultPayload;

/** The password itself is kept exactly as typed, including spaces. */
function clean(input: PasswordInput): PasswordInput {
  return {
    title: input.title.trim(),
    icon: input.icon,
    url: normalizeUrl(input.url) ?? "",
    username: input.username.trim(),
    password: input.password,
    notes: input.notes,
    tags: input.tags,
  };
}

function changeRecord(id: string, change: (record: PasswordRecord) => PasswordRecord): Change {
  return (payload) => ({
    ...payload,
    passwords: payload.passwords.map((record) => (record.id === id ? change(record) : record)),
  });
}

/** Call validatePasswordInput() for each one first. */
export function addPasswords(inputs: readonly PasswordInput[]): Change {
  const now = new Date().toISOString();
  const records = inputs.map(
    (input): PasswordRecord => ({
      ...clean(input),
      id: crypto.randomUUID(),
      passwordChangedAt: now,
      history: [],
      favorite: false,
      createdAt: now,
      updatedAt: now,
    }),
  );
  return (payload) => ({ ...payload, passwords: [...payload.passwords, ...records] });
}

export const addPassword = (input: PasswordInput): Change => addPasswords([input]);

/** Keeps the replaced password in the history of the record. */
function replacePassword(record: PasswordRecord, password: string, now: string): PasswordRecord {
  if (password === record.password) return record;
  return {
    ...record,
    password,
    passwordChangedAt: now,
    history: [{ password: record.password, replacedAt: now }, ...record.history].slice(
      0,
      MAX_OLD_PASSWORDS,
    ),
  };
}

/** New passwords with the id of their record. The old ones go to the history. */
export function replacePasswords(changes: readonly (readonly [string, string])[]): Change {
  const now = new Date().toISOString();
  return (payload) =>
    changes.reduce(
      (changed, [id, password]) =>
        changeRecord(id, (record) => ({
          ...replacePassword(record, password, now),
          updatedAt: now,
        }))(changed),
      payload,
    );
}

/** Keeps the id, the creation date, the favorite mark and the old password. */
export function editPassword(id: string, input: PasswordInput): Change {
  const now = new Date().toISOString();
  const { password, ...others } = clean(input);
  return changeRecord(id, (record) => ({
    ...replacePassword(record, password, now),
    ...others,
    updatedAt: now,
  }));
}

/** Uses an old password again. The current one takes its place in the history. */
export function restoreOldPassword(id: string, old: OldPassword): Change {
  const now = new Date().toISOString();
  return changeRecord(id, (record) => {
    const history = record.history.filter(
      ({ password, replacedAt }) => password !== old.password || replacedAt !== old.replacedAt,
    );
    return { ...replacePassword({ ...record, history }, old.password, now), updatedAt: now };
  });
}

export function toggleFavorite(id: string): Change {
  return changeRecord(id, (record) => ({ ...record, favorite: !record.favorite }));
}

/** Searches title, website, username and tags. Favorites come first, then by title. */
export function findPasswords(
  records: readonly PasswordRecord[],
  query: string,
  filter: ListFilter,
): PasswordRecord[] {
  const text = query.trim().toLowerCase();
  return records
    .filter((record) => matchesFilter(record, filter))
    .filter((record) =>
      [record.title, record.url, record.username, ...record.tags].some((field) =>
        field.toLowerCase().includes(text),
      ),
    )
    .sort(
      (a, b) => Number(b.favorite) - Number(a.favorite) || a.title.localeCompare(b.title),
    );
}
