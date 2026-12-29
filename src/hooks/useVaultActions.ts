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
import type { Texts } from "../i18n/en";
import { useTexts } from "../i18n/LanguageProvider";
import { VaultError, type VaultPayload } from "../core/vault/vault.types";

/** Only our own errors have a text, because they never contain a secret. */
function describeError(error: unknown, t: Texts): string {
  const isSafe = error instanceof VaultError || error instanceof CryptoError;
  return isSafe ? t.errors[error.code] : t.errors.unknown;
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
  const t = useTexts();

  async function run(action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      if (!isCancelled(error)) notify("error", describeError(error, t));
    }
  }

  /** For the windows that show their own error. Returns null on success. */
  async function attempt(action: () => Promise<void>): Promise<string | null> {
    try {
      await action();
      return null;
    } catch (error) {
      return isCancelled(error) ? "" : describeError(error, t);
    }
  }

  const isPasswordChangePending = () => manager.getSnapshot().isPasswordChangePending;

  /** Added to the questions that would lose a new master password. */
  const oldPasswordNote = () =>
    isPasswordChangePending() ? ` ${t.messages.keepsOldPassword}` : "";

  function notifySaved(text: string, hadNewPassword: boolean) {
    notify("success", hadNewPassword ? `${text} ${t.messages.useNewPassword}` : text);
  }

  const open = (source: File | FileSystemFileHandle) =>
    run(async () => {
      if (manager.getSnapshot().status === "unlocked") {
        // Check the new file first, so a bad one does not close the open vault.
        const file = source instanceof File ? source : await source.getFile();
        parseVaultFile(await readFileText(file));
        if (hasUnsavedWork) {
          const isConfirmed = await confirm({
            title: t.questions.openTitle,
            text: `${t.questions.openText}${oldPasswordNote()}`,
            action: t.questions.openAction,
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
        notify("info", t.messages.notSaved);
        return;
      }
      const { fileName } = manager.getSnapshot();
      notifySaved(t.messages.savedAs(fileName), hadNewPassword);
    });

  const exportCopy = () =>
    run(async () => {
      const { fileText, fileName } = await manager.exportFile();
      downloadFile(fileText, fileName);
      notify("info", t.messages.downloading(fileName));
    });

  /** Asks where to save only if no file is open for writing yet. */
  const save = () => {
    if (!manager.getSnapshot().canSaveInPlace) return canEditInPlace() ? saveAs() : exportCopy();
    return run(async () => {
      const hadNewPassword = isPasswordChangePending();
      await manager.save();
      notifySaved(t.messages.saved(manager.getSnapshot().fileName), hadNewPassword);
    });
  };

  const confirmExport = () =>
    run(async () => {
      const { isDirty: wasDirty, canSaveInPlace } = manager.getSnapshot();
      const hadNewPassword = isPasswordChangePending();
      manager.confirmExport();
      if (!canSaveInPlace) {
        notifySaved(t.messages.downloadConfirmed, hadNewPassword && !isPasswordChangePending());
      } else if (wasDirty) {
        notify("success", t.messages.backupDoneUnsaved);
      } else {
        // Only the date of the backup is new, so save it without asking.
        await manager.save();
        notify("success", t.messages.backupDone);
      }
    });

  function change(edit: (payload: VaultPayload) => VaultPayload): boolean {
    try {
      manager.update(edit);
      return true;
    } catch (error) {
      notify("error", describeError(error, t));
      return false;
    }
  }

  async function lock() {
    if (hasUnsavedWork) {
      const isConfirmed = await confirm({
        title: t.questions.lockTitle,
        text: `${t.questions.lockText}${oldPasswordNote()}`,
        action: t.questions.lockAction,
      });
      if (!isConfirmed) return;
    }
    manager.lock({ discardChanges: true });
    notify("success", t.messages.locked);
  }

  async function discardDraft() {
    const isConfirmed = await confirm({
      title: t.questions.draftTitle,
      text: `${t.questions.draftText}${oldPasswordNote()}`,
      action: t.questions.draftAction,
    });
    if (!isConfirmed) return;
    manager.discardDraft();
    notify("success", t.messages.draftDeleted);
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
