import type { VaultPayload } from "./vault.types";

const DAY_MS = 24 * 60 * 60 * 1000;

export const BACKUP_AFTER_DAYS = 30;

/**
 * "never": there has been something to lose for a day, and no backup.
 * "old": the last backup is over a month old, and something changed since.
 */
export function backupReminder(
  payload: VaultPayload,
  now: number = Date.now(),
): "never" | "old" | null {
  const records = [...payload.passwords, ...payload.creditCards, ...payload.secureNotes];
  const { lastBackupAt } = payload;
  if (lastBackupAt === null) {
    return records.some(({ createdAt }) => now - Date.parse(createdAt) > DAY_MS) ? "never" : null;
  }
  const isOld = now - Date.parse(lastBackupAt) > BACKUP_AFTER_DAYS * DAY_MS;
  // Both are ISO dates in UTC, so they sort as text.
  return isOld && records.some(({ updatedAt }) => updatedAt > lastBackupAt) ? "old" : null;
}
