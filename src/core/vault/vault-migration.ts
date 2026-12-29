import { VaultError } from "./vault.types";

export const CURRENT_SCHEMA_VERSION = 2;

/** The function at key N turns a version N payload into version N + 1. */
export type Migrations = Readonly<Record<number, (payload: object) => object>>;

const MIGRATIONS: Migrations = {
  // Version 2 added the icon of a password.
  1: (payload) =>
    "passwords" in payload && Array.isArray(payload.passwords)
      ? {
          ...payload,
          passwords: payload.passwords.map((record: unknown) =>
            typeof record === "object" && record !== null && !("icon" in record)
              ? { ...record, icon: "" }
              : record,
          ),
        }
      : payload,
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
