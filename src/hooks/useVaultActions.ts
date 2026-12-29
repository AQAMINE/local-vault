import type { Notify } from "../components/common/Toast";
import type { Confirm } from "../components/common/useConfirm";
import { CryptoError } from "../core/crypto/crypto.types";
import {
  canEditInPlace,
  downloadFile,
  pickVaultToOpen,
  pickWhereToSave,
  readFileText,
} from "../core/vault/vault-file-access";
import type { VaultManager } from "../core/vault/vault-manager";
import { parseVaultFile } from "../core/vault/vault-parser";
import { VaultError, type VaultPayload } from "../core/vault/vault.types";

/** Only our own errors are shown, because their messages never contain a secret. */
function describeError(error: unknown): string {
  const isSafe = error instanceof VaultError || error instanceof CryptoError;
  return isSafe ? error.message : "Something went wrong. Nothing was changed.";
}

const isCancelled = (error: unknown) => error instanceof VaultError && error.code === "CANCELLED";

interface Options {
  manager: VaultManager;
  notify: Notify;
  confirm: Confirm;
  /** Also true while a form with typed text is open. */
  hasUnsavedWork: boolean;
  /** Called when a file was loaded and needs its master password. */
  onNeedsPassword: () => void;
}

/** What the buttons do. Every result and error ends in a message for the user. */
export function useVaultActions(options: Options) {
  const { manager, notify, confirm, hasUnsavedWork, onNeedsPassword } = options;

  async function run(action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      if (!isCancelled(error)) notify("error", describeError(error));
    }
  }

  /** For the windows that show their own error. Returns null on success. */
  async function attempt(action: () => Promise<void>): Promise<string | null> {
    try {
      await action();
      return null;
    } catch (error) {
      return isCancelled(error) ? "" : describeError(error);
    }
  }

  const isPasswordChangePending = () => manager.getSnapshot().isPasswordChangePending;

  /** Added to the questions that would lose a new master password. */
  const oldPasswordNote = () =>
    isPasswordChangePending() ? " The file keeps its old master password." : "";

  function notifySaved(text: string, hadNewPassword: boolean) {
    notify("success", hadNewPassword ? `${text} Use your new master password from now on.` : text);
  }

  const open = (source: File | FileSystemFileHandle) =>
    run(async () => {
      if (manager.getSnapshot().status === "unlocked") {
        // Check the new file first, so a bad one does not close the open vault.
        const file = source instanceof File ? source : await source.getFile();
        parseVaultFile(await readFileText(file));
        if (hasUnsavedWork) {
          const isConfirmed = await confirm({
            title: "Open another vault without saving?",
            text: `This vault has unsaved changes. They will be lost.${oldPasswordNote()}`,
            action: "Open without saving",
          });
          if (!isConfirmed) return;
        }
        manager.lock({ discardChanges: true });
      }
      await manager.importFile(source);
      onNeedsPassword();
    });

  const pickAndOpen = () =>
    run(async () => {
      const handle = await pickVaultToOpen();
      if (handle) await open(handle);
    });

  const saveAs = () =>
    run(async () => {
      const hadNewPassword = isPasswordChangePending();
      if (!(await manager.saveAs(pickWhereToSave))) {
        notify("info", "Not saved, because no file was chosen.");
        return;
      }
      const { fileName } = manager.getSnapshot();
      notifySaved(`Saved to ${fileName}. The Save button keeps using this file.`, hadNewPassword);
    });

  const exportCopy = () =>
    run(async () => {
      const { fileText, fileName } = await manager.exportFile();
      downloadFile(fileText, fileName);
      notify("info", `Downloading ${fileName}.`);
    });

  /** Asks where to save only if no file is open for writing yet. */
  const save = () => {
    if (!manager.getSnapshot().canSaveInPlace) return canEditInPlace() ? saveAs() : exportCopy();
    return run(async () => {
      const hadNewPassword = isPasswordChangePending();
      await manager.save();
      notifySaved(`Saved to ${manager.getSnapshot().fileName}.`, hadNewPassword);
    });
  };

  const confirmExport = () =>
    run(async () => {
      const { isDirty: wasDirty, canSaveInPlace } = manager.getSnapshot();
      const hadNewPassword = isPasswordChangePending();
      manager.confirmExport();
      if (!canSaveInPlace) {
        notifySaved(
          "The downloaded file is now your saved vault.",
          hadNewPassword && !isPasswordChangePending(),
        );
      } else if (wasDirty) {
        notify("success", "Backup done. Press Save to keep your changes and the backup date.");
      } else {
        // Only the date of the backup is new, so save it without asking.
        await manager.save();
        notify("success", "Backup done.");
      }
    });

  function change(edit: (payload: VaultPayload) => VaultPayload): boolean {
    try {
      manager.update(edit);
      return true;
    } catch (error) {
      notify("error", describeError(error));
      return false;
    }
  }

  async function lock() {
    if (hasUnsavedWork) {
      const isConfirmed = await confirm({
        title: "Lock without saving?",
        text: `Your unsaved changes will be lost. Cancel and save first to keep them.${oldPasswordNote()}`,
        action: "Lock without saving",
      });
      if (!isConfirmed) return;
    }
    manager.lock({ discardChanges: true });
    notify("success", "Vault locked.");
  }

  async function discardDraft() {
    const isConfirmed = await confirm({
      title: "Delete the unsaved changes?",
      text: `They were kept, encrypted, when the vault locked. This cannot be undone.${oldPasswordNote()}`,
      action: "Delete changes",
    });
    if (!isConfirmed) return;
    manager.discardDraft();
    notify("success", "Unsaved changes deleted.");
  }

  return {
    attempt,
    open,
    pickAndOpen,
    save,
    saveAs,
    exportCopy,
    confirmExport,
    change,
    lock,
    discardDraft,
  };
}

export type VaultActions = ReturnType<typeof useVaultActions>;
