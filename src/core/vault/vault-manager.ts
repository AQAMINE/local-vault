import { CryptoError, type VaultEnvelope } from "../crypto/crypto.types";
import { createVaultKey, deriveVaultKey } from "../crypto/key-manager";
import { checkMasterPassword } from "../security/password-strength";
import { type EncryptedRevision, VaultSession } from "../security/session-manager";
import { readFileText, writeToHandle } from "./vault-file-access";
import { parseVaultFile, serializeEnvelope } from "./vault-parser";
import { createEmptyPayload } from "./vault-schema";
import { VaultError, type VaultPayload } from "./vault.types";

const DEFAULT_FILE_NAME = "my-vault.vault";

/** What the interface may see. It never includes the key. */
export interface VaultSnapshot {
  readonly status: "empty" | "locked" | "unlocked";
  readonly fileName: string;
  readonly isBusy: boolean;
  /** Also true while locked, if an encrypted draft holds unsaved changes. */
  readonly isDirty: boolean;
  /** True while locked with unsaved changes kept in an encrypted draft. */
  readonly hasDraft: boolean;
  /** True when save() can write to the opened file. */
  readonly canSaveInPlace: boolean;
  /** The name of a downloaded file, until the user confirms that it is there. */
  readonly pendingExportName: string | null;
  /** True while the file on disk still opens with the previous master password. */
  readonly isPasswordChangePending: boolean;
  /** Null unless the vault is unlocked. */
  readonly payload: VaultPayload | null;
}

/** The last encrypted version known to be saved. */
interface VaultFile {
  readonly name: string;
  readonly envelope: VaultEnvelope;
  readonly handle: FileSystemFileHandle | null;
  readonly lastModified: number | null;
}

interface PendingExport extends EncryptedRevision {
  readonly fileName: string;
  readonly backupAt: string;
  /** False when a file was open in place, so the download is only a second copy. */
  readonly isVaultFile: boolean;
}

export class VaultManager {
  #file: VaultFile | null = null;
  /** Unsaved changes, encrypted in memory by the automatic lock. */
  #draft: VaultEnvelope | null = null;
  #session: VaultSession | null = null;
  #operation: AbortController | null = null;
  #pendingExport: PendingExport | null = null;
  #snapshot: VaultSnapshot = this.#createSnapshot();
  readonly #listeners = new Set<() => void>();

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  readonly getSnapshot = (): VaultSnapshot => this.#snapshot;

  /** A new vault starts unsaved: it exists only in memory until it is saved. */
  create(masterPassword: string): Promise<void> {
    return this.#run(async (signal) => {
      this.#requireNothingToLose();
      if (!checkMasterPassword(masterPassword).isStrong) throw new VaultError("WEAK_PASSWORD");

      const vaultKey = await createVaultKey(masterPassword, signal);
      signal.throwIfAborted();
      this.#file = null;
      this.#session = new VaultSession(vaultKey, createEmptyPayload(), false);
    });
  }

  /** Loads and checks a file. The vault stays locked. */
  importFile(source: File | FileSystemFileHandle): Promise<void> {
    return this.#run(async (signal) => {
      this.#requireNothingToLose();

      const handle = source instanceof File ? null : source;
      const file = source instanceof File ? source : await source.getFile();
      const envelope = parseVaultFile(await readFileText(file));
      signal.throwIfAborted();
      this.#file = { name: file.name, envelope, handle, lastModified: file.lastModified };
    });
  }

  unlock(masterPassword: string): Promise<void> {
    return this.#run(async (signal) => {
      const envelope = this.#draft ?? this.#file?.envelope;
      if (this.#session || !envelope) throw new VaultError("WRONG_STATE");

      const vaultKey = await deriveVaultKey(masterPassword, envelope.kdf, signal);
      const session = await VaultSession.open(vaultKey, envelope, this.#draft === null);
      signal.throwIfAborted();
      this.#session = session;
      this.#draft = null;
    });
  }

  /**
   * Uses a new salt and a new key from now on. The file keeps the old password
   * until it is saved, so a failure or a lock in between loses nothing.
   */
  changeMasterPassword(current: string, next: string): Promise<void> {
    return this.#run(async (signal) => {
      const session = this.#requireSession();
      if (!checkMasterPassword(next).isStrong) throw new VaultError("WEAK_PASSWORD");

      const currentKey = await deriveVaultKey(current, session.kdf, signal);
      if (!(await session.hasSameKey(currentKey))) throw new VaultError("WRONG_PASSWORD");
      if (next === current) throw new VaultError("SAME_PASSWORD");

      const newKey = await createVaultKey(next, signal);
      signal.throwIfAborted();
      session.replaceKey(newKey);
    });
  }

  /** The only way to change records. */
  update(change: (payload: VaultPayload) => VaultPayload): void {
    this.#requireSession().update(change);
    this.#emit();
  }

  /** Writes to the opened file. */
  save(): Promise<void> {
    return this.#run(async (signal) => {
      const file = this.#file;
      if (!file?.handle) throw new VaultError("WRONG_STATE");
      const encrypted = await this.#requireSession().encrypt();
      signal.throwIfAborted();
      await this.#write(file.handle, encrypted, file.lastModified, signal);
    });
  }

  /**
   * Writes to a file chosen by the user. Encryption finishes before the picker
   * opens, so a failure there cannot affect an existing file. Returns false if
   * the user closes the picker.
   */
  saveAs(
    pick: (fileName: string) => Promise<FileSystemFileHandle | null>,
  ): Promise<boolean> {
    return this.#run(async (signal) => {
      const encrypted = await this.#requireSession().encrypt();
      signal.throwIfAborted();
      const handle = await pick(this.#fileName());
      signal.throwIfAborted();
      if (!handle) return false;
      await this.#write(handle, encrypted, null, signal);
      return true;
    });
  }

  /**
   * Returns the encrypted file for a download. A page cannot see whether a
   * download succeeded, so nothing counts as saved or backed up until
   * confirmExport().
   */
  exportFile(): Promise<{ fileText: string; fileName: string }> {
    return this.#run(async (signal) => {
      const backupAt = new Date().toISOString();
      const encrypted = await this.#requireSession().encrypt(backupAt);
      signal.throwIfAborted();
      const isVaultFile = !this.#file?.handle;
      const fileName = isVaultFile
        ? this.#fileName()
        : this.#fileName().replace(/\.vault$/, `-backup-${backupAt.slice(0, 10)}.vault`);
      this.#pendingExport = { ...encrypted, fileName, backupAt, isVaultFile };
      return { fileText: serializeEnvelope(encrypted.envelope), fileName };
    });
  }

  /** Call when the user says that the downloaded file is there. */
  confirmExport(): void {
    const session = this.#requireSession();
    if (!this.#pendingExport) throw new VaultError("WRONG_STATE");

    const { envelope, revision, fileName, backupAt, isVaultFile } = this.#pendingExport;
    this.#pendingExport = null;
    session.recordBackup(backupAt, isVaultFile);
    if (isVaultFile) {
      session.markSaved(revision);
      this.#file = { name: fileName, envelope, handle: null, lastModified: null };
    }
    this.#emit();
  }

  /**
   * For the automatic lock, when nobody is there to answer a question. Unsaved
   * changes are encrypted with the vault key and kept in memory, so the master
   * password brings them back. If encryption fails, the vault stays unlocked
   * rather than losing data.
   */
  lockKeepingDraft(): Promise<void> {
    if (!this.#session?.isDirty) {
      this.lock();
      return Promise.resolve();
    }
    this.#operation?.abort();
    this.#operation = null;
    return this.#run(async () => {
      const session = this.#requireSession();
      this.#session = null;
      this.#pendingExport = null;
      this.#emit();
      try {
        this.#draft = (await session.encrypt()).envelope;
      } catch (error) {
        this.#session = session;
        throw error;
      }
    });
  }

  /** Gives up the unsaved changes kept by lockKeepingDraft(). */
  discardDraft(): void {
    if (this.#operation) throw new VaultError("BUSY");
    this.#draft = null;
    this.#emit();
  }

  /** Stops a running operation. The vault stays as it was. */
  cancel(): void {
    this.#operation?.abort();
    this.#operation = null;
    this.#emit();
  }

  /** Drops the key and the records, and stops any running operation. */
  lock(options: { discardChanges: boolean } = { discardChanges: false }): void {
    if (this.#session?.isDirty && !options.discardChanges) throw new VaultError("UNSAVED_CHANGES");
    this.#operation?.abort();
    this.#operation = null;
    this.#session = null;
    this.#pendingExport = null;
    this.#emit();
  }

  async #write(
    handle: FileSystemFileHandle,
    { envelope, revision }: EncryptedRevision,
    expectedLastModified: number | null,
    signal: AbortSignal,
  ): Promise<void> {
    const previousFile = this.#file;
    let lastModified: number;
    try {
      const fileText = serializeEnvelope(envelope);
      lastModified = await writeToHandle(handle, fileText, expectedLastModified);
    } catch (error) {
      throw error instanceof VaultError ? error : new VaultError("SAVE_FAILED");
    }
    // The file was written, so remember it even if the vault was locked meanwhile.
    if (this.#file === previousFile) {
      this.#file = { name: handle.name, envelope, handle, lastModified };
    }
    signal.throwIfAborted();
    // A second copy still has to be confirmed, but an unsaved vault is saved now.
    if (this.#pendingExport?.isVaultFile) this.#pendingExport = null;
    this.#requireSession().markSaved(revision);
  }

  /** Runs one operation at a time and turns every failure into a safe error. */
  async #run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
    if (this.#operation) throw new VaultError("BUSY");
    const controller = new AbortController();
    this.#operation = controller;
    this.#emit();
    try {
      return await operation(controller.signal);
    } catch (error) {
      if (controller.signal.aborted) throw new VaultError("CANCELLED");
      if (error instanceof VaultError || error instanceof CryptoError) throw error;
      throw new VaultError(this.#session ? "SAVE_FAILED" : "INVALID_FILE");
    } finally {
      if (this.#operation === controller) this.#operation = null;
      this.#emit();
    }
  }

  #requireNothingToLose(): void {
    if (this.#session) throw new VaultError("WRONG_STATE");
    if (this.#draft) throw new VaultError("UNSAVED_CHANGES");
  }

  #requireSession(): VaultSession {
    if (!this.#session) throw new VaultError("WRONG_STATE");
    return this.#session;
  }

  #fileName(): string {
    const name = this.#file?.name ?? DEFAULT_FILE_NAME;
    return name.endsWith(".vault") ? name : `${name}.vault`;
  }

  #createSnapshot(): VaultSnapshot {
    // Every master password has its own salt, so a different salt means a new password.
    const savedSalt = this.#file?.envelope.kdf.salt;
    const currentSalt = this.#session?.kdf.salt ?? this.#draft?.kdf.salt ?? savedSalt;
    return {
      status: this.#session ? "unlocked" : this.#file || this.#draft ? "locked" : "empty",
      fileName: this.#fileName(),
      isBusy: this.#operation !== null,
      isDirty: this.#session?.isDirty ?? this.#draft !== null,
      hasDraft: this.#draft !== null,
      canSaveInPlace: Boolean(this.#file?.handle),
      pendingExportName: this.#pendingExport?.fileName ?? null,
      isPasswordChangePending: savedSalt !== undefined && savedSalt !== currentSalt,
      payload: this.#session?.payload ?? null,
    };
  }

  #emit(): void {
    this.#snapshot = this.#createSnapshot();
    for (const listener of this.#listeners) listener();
  }
}
