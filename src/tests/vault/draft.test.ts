// @vitest-environment node
import { expect, test, vi } from "vitest";
import { VaultSession } from "../../core/security/session-manager";
import { VaultManager } from "../../core/vault/vault-manager";
import { addPassword } from "../../features/passwords/services/password.service";

const PASSWORD = "a long master password";
const entry = addPassword({ title: "Mail", icon: "", url: "", username: "", password: "x", notes: "", tags: [] });

async function vaultWithUnsavedEntry() {
  const manager = new VaultManager();
  await manager.create(PASSWORD);
  manager.update(entry);
  return manager;
}

test("the automatic lock keeps unsaved changes, encrypted, until the next unlock", async () => {
  const manager = await vaultWithUnsavedEntry();
  const locking = manager.lockKeepingDraft();
  expect(manager.getSnapshot().payload).toBeNull();
  await locking;
  expect(manager.getSnapshot()).toMatchObject({
    status: "locked",
    isDirty: true,
    hasDraft: true,
    payload: null,
  });

  await expect(manager.unlock("not the right password")).rejects.toMatchObject({
    code: "AUTHENTICATION_FAILED",
  });
  expect(manager.getSnapshot().hasDraft).toBe(true);

  await manager.unlock(PASSWORD);
  expect(manager.getSnapshot()).toMatchObject({
    status: "unlocked",
    isDirty: true,
    hasDraft: false,
  });
  expect(manager.getSnapshot().payload?.passwords).toHaveLength(1);
});

test("a draft cannot be replaced by another vault until it is discarded", async () => {
  const manager = await vaultWithUnsavedEntry();
  await manager.lockKeepingDraft();
  await expect(manager.create(PASSWORD)).rejects.toMatchObject({ code: "UNSAVED_CHANGES" });
  await expect(manager.importFile(new File([""], "x.vault"))).rejects.toMatchObject({
    code: "UNSAVED_CHANGES",
  });
  manager.discardDraft();
  expect(manager.getSnapshot()).toMatchObject({ status: "empty", isDirty: false });
});

test("without unsaved changes there is no draft", async () => {
  const manager = await vaultWithUnsavedEntry();
  await manager.exportFile();
  manager.confirmExport();
  await manager.lockKeepingDraft();
  expect(manager.getSnapshot()).toMatchObject({ status: "locked", hasDraft: false });
});

test("locks even while a save window is still open", async () => {
  const manager = await vaultWithUnsavedEntry();
  let closePicker: (handle: null) => void = () => undefined;
  const saving = manager.saveAs(() => new Promise((resolve) => (closePicker = resolve)));
  await vi.waitFor(() => expect(manager.getSnapshot().isBusy).toBe(true));
  await new Promise((resolve) => setTimeout(resolve, 50));
  await manager.lockKeepingDraft();
  closePicker(null);
  await expect(saving).rejects.toMatchObject({ code: "CANCELLED" });
  expect(manager.getSnapshot()).toMatchObject({ status: "locked", hasDraft: true, isBusy: false });
});

test("stays unlocked if the draft cannot be encrypted", async () => {
  const manager = await vaultWithUnsavedEntry();
  const encrypt = vi.spyOn(VaultSession.prototype, "encrypt").mockRejectedValue(new Error("x"));
  await expect(manager.lockKeepingDraft()).rejects.toMatchObject({ code: "SAVE_FAILED" });
  encrypt.mockRestore();
  expect(manager.getSnapshot()).toMatchObject({ status: "unlocked", isDirty: true });
});
