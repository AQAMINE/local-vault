import { VaultError } from "./vault.types";

export const CURRENT_SCHEMA_VERSION = 3;

/** The function at key N turns a version N payload into version N + 1. */
export type Migrations = Readonly<Record<number, (payload: object) => object>>;

/** Bad records are passed on as they are, because the validation afterwards refuses them. */
function changePasswords(payload: object, change: (record: object) => object): object {
  if (!("passwords" in payload) || !Array.isArray(payload.passwords)) return payload;
  const passwords = payload.passwords.map((record: unknown) =>
    typeof record === "object" && record !== null ? change(record) : record,
  );
  return { ...payload, passwords };
}

const MIGRATIONS: Migrations = {
  // Version 2 added the icon of a password.
  1: (payload) => changePasswords(payload, (record) => ({ ...record, icon: "" })),
  // Version 3 added the trash, old passwords and the date of the last backup.
  2: (payload) => ({
    ...changePasswords(payload, (record) => ({
      ...record,
      // The password is at least as old as the last change of the record.
      passwordChangedAt: "updatedAt" in record ? record.updatedAt : null,
      history: [],
    })),
    deletedPasswords: [],
    deletedCards: [],
    lastBackupAt: null,
  }),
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
