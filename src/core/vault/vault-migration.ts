import { VaultError } from "./vault.types";

export const CURRENT_SCHEMA_VERSION = 7;

/** The function at key N turns a version N payload into version N + 1. */
export type Migrations = Readonly<Record<number, (payload: object) => object>>;

/** Bad records are passed on as they are, because the validation afterwards refuses them. */
function changeList(payload: object, name: string, change: (record: object) => object): object {
  const list: unknown = (payload as Record<string, unknown>)[name];
  if (!Array.isArray(list)) return payload;
  const changed = list.map((record: unknown) =>
    typeof record === "object" && record !== null ? change(record) : record,
  );
  return { ...payload, [name]: changed };
}

const addTags = (record: object) => ({ ...record, tags: [] });

const addColor = (record: object) => ({ ...record, color: "" });

const addSecurityCode = (record: object) => ({ ...record, securityCode: "" });

/** The same change for a record that is in the trash. */
const inTrash = (change: (record: object) => object) => (deleted: object) =>
  "record" in deleted && typeof deleted.record === "object" && deleted.record !== null
    ? { ...deleted, record: change(deleted.record) }
    : deleted;

const MIGRATIONS: Migrations = {
  // Version 2 added the icon of a password.
  1: (payload) => changeList(payload, "passwords", (record) => ({ ...record, icon: "" })),
  // Version 3 added the trash, old passwords and the date of the last backup.
  2: (payload) => ({
    ...changeList(payload, "passwords", (record) => ({
      ...record,
      // The password is at least as old as the last change of the record.
      passwordChangedAt: "updatedAt" in record ? record.updatedAt : null,
      history: [],
    })),
    deletedPasswords: [],
    deletedCards: [],
    lastBackupAt: null,
  }),
  // Version 4 added tags and secure notes.
  3: (payload) => {
    let next = payload;
    for (const name of ["passwords", "creditCards"]) next = changeList(next, name, addTags);
    for (const name of ["deletedPasswords", "deletedCards"]) {
      next = changeList(next, name, inTrash(addTags));
    }
    return { ...next, secureNotes: [], deletedNotes: [] };
  },
  // Version 5 added the color of a card.
  4: (payload) =>
    changeList(changeList(payload, "creditCards", addColor), "deletedCards", inTrash(addColor)),
  // Version 6 added the color of a note.
  5: (payload) =>
    changeList(changeList(payload, "secureNotes", addColor), "deletedNotes", inTrash(addColor)),
  // Version 7 added the security code of a card.
  6: (payload) =>
    changeList(
      changeList(payload, "creditCards", addSecurityCode),
      "deletedCards",
      inTrash(addSecurityCode),
    ),
};

/** Upgrades an older payload one version at a time. Validate the result afterwards. */
export function migratePayload(
  payload: unknown,
  migrations: Migrations = MIGRATIONS,
  targetVersion: number = CURRENT_SCHEMA_VERSION,
): unknown {
  if (typeof payload !== "object" || payload === null || !("schemaVersion" in payload)) {
    throw new VaultError("INVALID_PAYLOAD");
  }
  const { schemaVersion } = payload;
  if (typeof schemaVersion !== "number" || !Number.isInteger(schemaVersion) || schemaVersion < 1) {
    throw new VaultError("INVALID_PAYLOAD");
  }
  if (schemaVersion > targetVersion) throw new VaultError("UNSUPPORTED_SCHEMA");

  let current: object = payload;
  for (let version = schemaVersion; version < targetVersion; version++) {
    const migrate = migrations[version];
    if (!migrate) throw new VaultError("UNSUPPORTED_SCHEMA");
    current = { ...migrate(current), schemaVersion: version + 1 };
  }
  return current;
}
