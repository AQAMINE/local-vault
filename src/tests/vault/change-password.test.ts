// @vitest-environment node
import { expect, test, vi } from "vitest";
import { parseVaultFile } from "../../core/vault/vault-parser";
import { VaultManager } from "../../core/vault/vault-manager";
import { addPassword } from "../../features/passwords/services/password.service";
import {
  OLD_VAULT_2_FILE,
  OLD_VAULT_2_PASSWORD,
  OLD_VAULT_3_FILE,
  OLD_VAULT_3_PASSWORD,
  OLD_VAULT_4_FILE,
  OLD_VAULT_4_PASSWORD,
  OLD_VAULT_5_FILE,
  OLD_VAULT_5_PASSWORD,
  OLD_VAULT_6_FILE,
  OLD_VAULT_6_PASSWORD,
  OLD_VAULT_FILE,
  OLD_VAULT_PASSWORD,
} from "../fixtures/old-vault";

const NEXT = "violet tractor hums at dawn";

const mail = addPassword({ title: "Mail", icon: "", url: "", username: "", password: "x", notes: "", tags: [] });

async function load(fileText: string) {
  const manager = new VaultManager();
  await manager.importFile(new File([fileText], "test.vault"));
  return manager;
}

async function openOldVault() {
  const manager = await load(OLD_VAULT_FILE);
  await manager.unlock(OLD_VAULT_PASSWORD);
  return manager;
}

test("a vault from before the password check still opens, even with a weak password", async () => {
  const manager = await openOldVault();
  expect(manager.getSnapshot().payload?.passwords[0]).toMatchObject({
    title: "From version 0.1",
    icon: "",
    password: "old-secret",
  });
});

test("a vault with content version 2 still opens", async () => {
  const manager = await load(OLD_VAULT_2_FILE);
  await manager.unlock(OLD_VAULT_2_PASSWORD);
  expect(manager.getSnapshot()).toMatchObject({
    isDirty: false,
    payload: {
      schemaVersion: 7,
      passwords: [{ title: "From version 0.2", icon: "github", password: "old-secret" }],
      creditCards: [{ holderName: "Test Holder" }],
      deletedPasswords: [],
      lastBackupAt: null,
    },
  });
});

test("a vault with content version 3 still opens, with its history and trash", async () => {
  // The trash is emptied after 30 days, so go back to the day when the file was made.
  vi.useFakeTimers({ now: new Date("2026-12-30T00:00:00Z"), toFake: ["Date"] });
  const manager = await load(OLD_VAULT_3_FILE);
  await manager.unlock(OLD_VAULT_3_PASSWORD);
  vi.useRealTimers();
  expect(manager.getSnapshot().payload).toMatchObject({
    schemaVersion: 7,
    passwords: [{ password: "second-secret", history: [{ password: "first-secret" }], tags: [] }],
    creditCards: [{ holderName: "Test Holder", tags: [] }],
    secureNotes: [],
    deletedPasswords: [{ record: { title: "In the trash", tags: [] } }],
    deletedNotes: [],
  });
});

test("a vault with content version 4 still opens, and its cards have no color", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-31T12:00:00Z"), toFake: ["Date"] });
  const manager = await load(OLD_VAULT_4_FILE);
  await manager.unlock(OLD_VAULT_4_PASSWORD);
  vi.useRealTimers();
  expect(manager.getSnapshot()).toMatchObject({
    isDirty: false,
    payload: {
      schemaVersion: 7,
      creditCards: [{ holderName: "Amina", color: "", tags: ["Bank"] }],
      deletedCards: [{ record: { holderName: "Karim", color: "" } }],
    },
  });
});

test("a vault with content version 5 still opens, and keeps the color of a card", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-31T12:00:00Z"), toFake: ["Date"] });
  const manager = await load(OLD_VAULT_5_FILE);
  await manager.unlock(OLD_VAULT_5_PASSWORD);
  vi.useRealTimers();
  expect(manager.getSnapshot()).toMatchObject({
    isDirty: false,
    payload: {
      schemaVersion: 7,
      creditCards: [{ holderName: "Amina", color: "#1f56c5" }],
      secureNotes: [{ title: "Wi-Fi", content: "old-secret", color: "" }],
      deletedNotes: [{ record: { title: "In the trash", color: "" } }],
    },
  });
});

test("a vault with content version 6 still opens, and its cards have no security code", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-31T12:00:00Z"), toFake: ["Date"] });
  const manager = await load(OLD_VAULT_6_FILE);
  await manager.unlock(OLD_VAULT_6_PASSWORD);
  vi.useRealTimers();
  expect(manager.getSnapshot()).toMatchObject({
    isDirty: false,
    payload: {
      schemaVersion: 7,
      creditCards: [{ holderName: "Amina", color: "#1f56c5", securityCode: "" }],
      secureNotes: [{ title: "Wi-Fi", color: "#c9a24a" }],
      deletedCards: [{ record: { holderName: "Karim", securityCode: "" } }],
    },
  });
});

test("after a change and a save, only the new password opens the file", async () => {
  const manager = await openOldVault();
  const payload = manager.getSnapshot().payload;
  await manager.changeMasterPassword(OLD_VAULT_PASSWORD, NEXT);
  expect(manager.getSnapshot()).toMatchObject({ isDirty: true, isPasswordChangePending: true });

  const { fileText } = await manager.exportFile();
  manager.confirmExport();
  expect(manager.getSnapshot()).toMatchObject({ isDirty: false, isPasswordChangePending: false });
  expect(parseVaultFile(fileText).kdf.salt).not.toBe(parseVaultFile(OLD_VAULT_FILE).kdf.salt);

  const reopened = await load(fileText);
  await expect(reopened.unlock(OLD_VAULT_PASSWORD)).rejects.toMatchObject({
    code: "AUTHENTICATION_FAILED",
  });
  await reopened.unlock(NEXT);
  expect(reopened.getSnapshot().payload).toEqual({
    ...payload,
    lastBackupAt: expect.any(String),
  });
});

test.each([
  ["a wrong current password", "not the password", NEXT, "WRONG_PASSWORD"],
  ["a weak new password", OLD_VAULT_PASSWORD, "Password1234!", "WEAK_PASSWORD"],
])("%s changes nothing", async (_name, current, next, code) => {
  const manager = await openOldVault();
  await expect(manager.changeMasterPassword(current, next)).rejects.toMatchObject({ code });
  expect(manager.getSnapshot()).toMatchObject({
    status: "unlocked",
    isBusy: false,
    isDirty: false,
    isPasswordChangePending: false,
  });
});

test("the new password must be different", async () => {
  const manager = new VaultManager();
  await manager.create(NEXT);
  await expect(manager.changeMasterPassword(NEXT, NEXT)).rejects.toMatchObject({
    code: "SAME_PASSWORD",
  });
});

test("cancelling keeps the old password and the vault open", async () => {
  const manager = await openOldVault();
  const changing = manager.changeMasterPassword(OLD_VAULT_PASSWORD, NEXT);
  manager.cancel();
  await expect(changing).rejects.toMatchObject({ code: "CANCELLED" });
  expect(manager.getSnapshot()).toMatchObject({
    status: "unlocked",
    isBusy: false,
    isPasswordChangePending: false,
  });
});

test("the automatic lock during a change keeps the old password", async () => {
  const manager = await openOldVault();
  manager.update(mail);
  // Expect the error before the lock: the change can stop while the lock is still running.
  const cancelled = expect(
    manager.changeMasterPassword(OLD_VAULT_PASSWORD, NEXT),
  ).rejects.toMatchObject({ code: "CANCELLED" });
  await manager.lockKeepingDraft();
  await cancelled;
  await manager.unlock(OLD_VAULT_PASSWORD);
  expect(manager.getSnapshot().payload?.passwords).toHaveLength(2);
});

test("an unsaved change survives the automatic lock, and can be given up", async () => {
  const manager = await openOldVault();
  await manager.changeMasterPassword(OLD_VAULT_PASSWORD, NEXT);
  await manager.lockKeepingDraft();
  expect(manager.getSnapshot()).toMatchObject({ hasDraft: true, isPasswordChangePending: true });
  await expect(manager.unlock(OLD_VAULT_PASSWORD)).rejects.toThrow();
  await manager.unlock(NEXT);

  await manager.lockKeepingDraft();
  manager.discardDraft();
  expect(manager.getSnapshot().isPasswordChangePending).toBe(false);
  await manager.unlock(OLD_VAULT_PASSWORD);
});

test("a download made before the change does not count as saved", async () => {
  const manager = await openOldVault();
  await manager.exportFile();
  await manager.changeMasterPassword(OLD_VAULT_PASSWORD, NEXT);
  manager.confirmExport();
  expect(manager.getSnapshot()).toMatchObject({ isDirty: true, isPasswordChangePending: true });
});
