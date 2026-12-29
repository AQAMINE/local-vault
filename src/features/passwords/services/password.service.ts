import type { PasswordRecord, VaultPayload } from "../../../core/vault/vault.types";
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
  };
}

function changeRecord(id: string, change: (record: PasswordRecord) => PasswordRecord): Change {
  return (payload) => ({
    ...payload,
    passwords: payload.passwords.map((record) => (record.id === id ? change(record) : record)),
  });
}

/** Call validatePasswordInput() first. */
export function addPassword(input: PasswordInput): Change {
  const now = new Date().toISOString();
  const record: PasswordRecord = {
    ...clean(input),
    id: crypto.randomUUID(),
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
  return (payload) => ({ ...payload, passwords: [...payload.passwords, record] });
}

/** Keeps the id, the creation date and the favorite mark. */
export function editPassword(id: string, input: PasswordInput): Change {
  const updatedAt = new Date().toISOString();
  return changeRecord(id, (record) => ({ ...record, ...clean(input), updatedAt }));
}

export function toggleFavorite(id: string): Change {
  return changeRecord(id, (record) => ({ ...record, favorite: !record.favorite }));
}

export function deletePassword(id: string): Change {
  return (payload) => ({
    ...payload,
    passwords: payload.passwords.filter((record) => record.id !== id),
  });
}

/** Searches title, website and username. Favorites come first, then by title. */
export function findPasswords(
  records: readonly PasswordRecord[],
  query: string,
  favoritesOnly: boolean,
): PasswordRecord[] {
  const text = query.trim().toLowerCase();
  return records
    .filter((record) => !favoritesOnly || record.favorite)
    .filter((record) =>
      [record.title, record.url, record.username].some((field) =>
        field.toLowerCase().includes(text),
      ),
    )
    .sort(
      (a, b) => Number(b.favorite) - Number(a.favorite) || a.title.localeCompare(b.title),
    );
}
