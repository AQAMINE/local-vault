// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { backupReminder } from "../../core/vault/vault-backup";
import { VaultManager } from "../../core/vault/vault-manager";
import { createEmptyPayload, validatePayload } from "../../core/vault/vault-schema";
import {
  daysLeft,
  deleteForever,
  deleteRecord,
  emptyTrash,
  removeExpired,
  restoreRecord,
} from "../../core/vault/vault-trash";
import { addCard } from "../../features/credit-cards/services/card.service";
import { addPassword, editPassword } from "../../features/passwords/services/password.service";

const START = Date.parse("2026-01-01T00:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const setDay = (day: number) => vi.setSystemTime(START + day * DAY);

const input = { title: "Mail", icon: "", url: "", username: "", password: "x", notes: "", tags: [] };
const card = {
  holderName: "Amina",
  cardNumber: "4111111111111111",
  expiryMonth: 1,
  expiryYear: 2030,
  securityCode: "",
  color: "",
  notes: "", tags: []
};

beforeEach(() => void vi.useFakeTimers({ now: START, toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

describe("trash", () => {
  const full = () => addCard(card)(addPassword(input)(createEmptyPayload()));

  test("a deleted record comes back exactly as it was", () => {
    const before = full();
    for (const { id } of [before.passwords[0]!, before.creditCards[0]!]) {
      const deleted = deleteRecord(id)(before);
      expect(deleted.passwords.length + deleted.creditCards.length).toBe(1);
      expect(deleted.deletedPasswords.length + deleted.deletedCards.length).toBe(1);
      expect(validatePayload(deleted)).toEqual(deleted);
      expect(restoreRecord(id)(deleted)).toEqual(before);
    }
  });

  test("an unknown id changes nothing", () => {
    const before = full();
    for (const change of [deleteRecord, restoreRecord, deleteForever]) {
      expect(change("unknown")(before)).toEqual(before);
    }
  });

  test("deletes one record forever, or everything", () => {
    let payload = full();
    const [password, bankCard] = [payload.passwords[0]!, payload.creditCards[0]!];
    payload = deleteRecord(bankCard.id)(deleteRecord(password.id)(payload));
    const one = deleteForever(password.id)(payload);
    expect(one.deletedPasswords).toEqual([]);
    expect(one.deletedCards).toHaveLength(1);
    expect(emptyTrash(payload)).toEqual(createEmptyPayload());
  });

  test("drops records after 30 days, not earlier", () => {
    const payload = deleteRecord(full().passwords[0]!.id)(full());
    const deleted = { ...payload, deletedPasswords: [{ deletedAt: new Date().toISOString(), record: full().passwords[0]! }] };
    setDay(29.5);
    expect(daysLeft(deleted.deletedPasswords[0]!.deletedAt)).toBe(1);
    expect(removeExpired(deleted).deletedPasswords).toHaveLength(1);
    setDay(30);
    expect(removeExpired(deleted).deletedPasswords).toHaveLength(0);
  });
});

describe("backup reminder", () => {
  test("waits a day for the first backup, then a month after each one", () => {
    let payload = addPassword(input)(createEmptyPayload());
    expect(backupReminder(createEmptyPayload())).toBeNull();
    expect(backupReminder(payload)).toBeNull();
    setDay(2);
    expect(backupReminder(payload)).toBe("never");

    payload = { ...payload, lastBackupAt: new Date().toISOString() };
    setDay(40);
    expect(backupReminder(payload)).toBeNull();
    payload = editPassword(payload.passwords[0]!.id, { ...input, password: "y" })(payload);
    expect(backupReminder(payload)).toBe("old");
    setDay(31);
    expect(backupReminder(payload)).toBeNull();
  });

  test("a second copy of an open file counts only after confirmation", async () => {
    const manager = new VaultManager();
    await manager.create("a long master password");
    let content = "";
    const handle = {
      name: "disk.vault",
      getFile: async () => new File([content], "disk.vault", { lastModified: 1 }),
      createWritable: async () => ({
        write: async (text: string) => void (content = text),
        close: async () => undefined,
        abort: async () => undefined,
      }),
    } as unknown as FileSystemFileHandle;
    await manager.saveAs(async () => handle);

    const { fileText, fileName } = await manager.exportFile();
    expect(fileName).toBe("disk-backup-2026-01-01.vault");
    expect(manager.getSnapshot()).toMatchObject({
      isDirty: false,
      pendingExportName: fileName,
      payload: { lastBackupAt: null },
    });

    // Saving in between does not answer the question about the copy.
    await manager.save();
    expect(manager.getSnapshot().pendingExportName).toBe(fileName);
    manager.confirmExport();
    expect(manager.getSnapshot()).toMatchObject({
      isDirty: true,
      canSaveInPlace: true,
      fileName: "disk.vault",
      pendingExportName: null,
      payload: { lastBackupAt: "2026-01-01T00:00:00.000Z" },
    });

    const copy = new VaultManager();
    await copy.importFile(new File([fileText], fileName));
    await copy.unlock("a long master password");
    expect(copy.getSnapshot().payload?.lastBackupAt).toBe("2026-01-01T00:00:00.000Z");
  });
});
