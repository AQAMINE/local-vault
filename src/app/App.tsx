import { type FormEvent, useEffect, useState } from "react";
import { CryptoError } from "../core/crypto/crypto.types";
import {
  canEditInPlace,
  downloadFile,
  pickVaultToOpen,
  pickWhereToSave,
} from "../core/vault/vault-file-access";
import { MIN_MASTER_PASSWORD_CHARS } from "../core/vault/vault-manager";
import { VaultError, type VaultPayload } from "../core/vault/vault.types";
import { CardSection } from "../features/credit-cards/components/CardSection";
import { PasswordSection } from "../features/passwords/components/PasswordSection";
import { LOCK_DELAYS_MINUTES, useInactivityLock } from "../hooks/useInactivityLock";
import { CLEAR_DELAYS_SECONDS, useSecretClipboard } from "../hooks/useSecretClipboard";
import { useVault } from "../hooks/useVault";

/** Reads the fields and empties the form, so the password never enters React state. */
function takeFields(event: FormEvent<HTMLFormElement>): FormData {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  event.currentTarget.reset();
  return fields;
}

export function App() {
  const { vault, manager } = useVault();
  const [message, setMessage] = useState("");
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [isEditingCard, setIsEditingCard] = useState(false);
  const clipboard = useSecretClipboard(vault.status === "unlocked");
  const isEditing = isEditingPassword || isEditingCard;
  const hasUnsavedWork = vault.isDirty || isEditing;

  const inactivityLock = useInactivityLock(vault.status === "unlocked", async () => {
    try {
      await manager.lockKeepingDraft();
      setMessage(
        isEditing
          ? "Locked after inactivity. The form that was open was closed without saving its text."
          : "Locked after inactivity.",
      );
    } catch {
      setMessage("The automatic lock failed, so the vault is still open. Save and lock it now.");
    }
  });

  // Leaving the page must not keep an unlocked vault in the browser's back/forward cache.
  useEffect(() => {
    const lockNow = () => manager.lock({ discardChanges: true });
    window.addEventListener("pagehide", lockNow);
    return () => window.removeEventListener("pagehide", lockNow);
  }, [manager]);

  useEffect(() => {
    if (!hasUnsavedWork) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedWork]);

  async function run(action: () => Promise<string | void>) {
    setMessage("");
    try {
      setMessage((await action()) ?? "");
    } catch (error) {
      const isSafe = error instanceof VaultError || error instanceof CryptoError;
      setMessage(isSafe ? error.message : "Something went wrong.");
    }
  }

  function create(event: FormEvent<HTMLFormElement>) {
    const fields = takeFields(event);
    const password = String(fields.get("password"));
    if (password !== fields.get("confirmation")) {
      setMessage("The two passwords are different.");
      return;
    }
    void run(() => manager.create(password));
  }

  function unlock(event: FormEvent<HTMLFormElement>) {
    const password = String(takeFields(event).get("password"));
    void run(() => manager.unlock(password));
  }

  const openInPlace = () =>
    run(async () => {
      const handle = await pickVaultToOpen();
      if (handle) await manager.importFile(handle);
    });

  const saveAs = () =>
    run(async () => {
      if (!(await manager.saveAs(pickWhereToSave))) return "Not saved.";
      return `Saved. The Save button will keep using ${manager.getSnapshot().fileName}.`;
    });

  const exportCopy = () =>
    run(async () => {
      const { fileText, fileName } = await manager.exportFile();
      downloadFile(fileText, fileName);
    });

  /** Asks where to save only if no file is open for writing yet. */
  function save() {
    if (vault.canSaveInPlace) {
      return run(async () => {
        await manager.save();
        return "Saved.";
      });
    }
    return canEditInPlace() ? saveAs() : exportCopy();
  }

  function confirmExport() {
    manager.confirmExport();
    setMessage("Saved.");
  }

  function change(edit: (payload: VaultPayload) => VaultPayload): boolean {
    setMessage("");
    try {
      manager.update(edit);
      return true;
    } catch (error) {
      setMessage(error instanceof VaultError ? error.message : "Something went wrong.");
      return false;
    }
  }

  async function copy(text: string, label: string) {
    try {
      await clipboard.copy(text);
      setMessage(`${label} copied. Clearing it in ${clipboard.clearAfterSeconds} seconds.`);
    } catch {
      setMessage("The browser did not allow copying.");
    }
  }

  function lock() {
    if (hasUnsavedWork && !window.confirm("Lock and lose your unsaved changes?")) return;
    manager.lock({ discardChanges: true });
    setMessage("");
  }

  function discardDraft() {
    if (!window.confirm("Delete the unsaved changes for good?")) return;
    manager.discardDraft();
    setMessage("");
  }

  return (
    <main>
      <h1>Local Vault</h1>
      <p role="status">
        {vault.isBusy && "Working…"}
        {!vault.isBusy && vault.status === "empty" && "Locked. No vault is open."}
        {!vault.isBusy && vault.status === "locked" && `Locked: ${vault.fileName}`}
        {!vault.isBusy &&
          vault.hasDraft &&
          ". Your unsaved changes are kept, encrypted, until you close this page."}
        {!vault.isBusy &&
          vault.status === "unlocked" &&
          (vault.isDirty ? "Unlocked. You have unsaved changes." : "Unlocked. All changes saved.")}
      </p>
      <p role="alert">{message}</p>

      {vault.status !== "unlocked" && (
        <fieldset disabled={vault.isBusy}>
          {vault.status === "locked" && (
            <form onSubmit={unlock}>
              <h2>Unlock vault</h2>
              <label>
                Master password{" "}
                <input name="password" type="password" autoComplete="off" required />
              </label>{" "}
              <button type="submit">Unlock</button>{" "}
              {vault.hasDraft && (
                <button type="button" onClick={discardDraft}>
                  Discard unsaved changes
                </button>
              )}
            </form>
          )}
        </fieldset>
      )}

      {vault.status !== "unlocked" && !vault.hasDraft && (
        <fieldset disabled={vault.isBusy}>
          <h2>Open a vault file</h2>
          {canEditInPlace() && (
            <p>
              <button type="button" onClick={openInPlace}>
                Open and edit in place
              </button>
            </p>
          )}
          <label>
            Import a vault file{" "}
            <input
              type="file"
              accept=".vault"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void run(() => manager.importFile(file));
              }}
            />
          </label>
          {canEditInPlace() && (
            <p>
              Importing opens a copy, so the first Save asks where to write. Open and edit in place
              saves straight to the same file.
            </p>
          )}

          <form onSubmit={create}>
            <h2>Create a new vault</h2>
            <p>There is no way to recover a forgotten master password.</p>
            <label>
              New master password{" "}
              <input
                name="password"
                type="password"
                autoComplete="off"
                minLength={MIN_MASTER_PASSWORD_CHARS}
                required
              />
            </label>{" "}
            <label>
              Repeat it{" "}
              <input name="confirmation" type="password" autoComplete="off" required />
            </label>{" "}
            <button type="submit">Create vault</button>
          </form>
        </fieldset>
      )}

      {vault.payload && (
        <>
          <fieldset disabled={vault.isBusy || isEditing}>
            <button type="button" onClick={save}>
              Save
            </button>{" "}
            {vault.canSaveInPlace && (
              <button type="button" onClick={saveAs}>
                Save as…
              </button>
            )}{" "}
            <button type="button" onClick={exportCopy}>
              Export a copy
            </button>
          </fieldset>
          <button type="button" onClick={lock}>
            Lock
          </button>
          {vault.isExportPending && (
            <p>
              Check that {vault.fileName} is in your downloads.{" "}
              <button type="button" onClick={confirmExport}>
                The file is there
              </button>
            </p>
          )}
          {isEditing && <p>Finish or cancel the open form before saving the vault.</p>}
          <p>
            <label>
              Clear copied secrets after{" "}
              <select
                value={clipboard.clearAfterSeconds}
                onChange={(event) => clipboard.setClearAfterSeconds(Number(event.target.value))}
              >
                {CLEAR_DELAYS_SECONDS.map((seconds) => (
                  <option key={seconds} value={seconds}>
                    {seconds} seconds
                  </option>
                ))}
              </select>
            </label>{" "}
            <label>
              Lock when inactive for{" "}
              <select
                value={inactivityLock.minutes}
                onChange={(event) => inactivityLock.setMinutes(Number(event.target.value))}
              >
                {LOCK_DELAYS_MINUTES.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} min
                  </option>
                ))}
              </select>
            </label>
          </p>
          <PasswordSection
            records={vault.payload.passwords}
            onChange={change}
            onCopy={copy}
            onEditingChange={setIsEditingPassword}
          />
          <CardSection
            records={vault.payload.creditCards}
            onChange={change}
            onCopy={copy}
            onEditingChange={setIsEditingCard}
          />
        </>
      )}
    </main>
  );
}
