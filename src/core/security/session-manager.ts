import type { KdfConfig, VaultEnvelope, VaultKey } from "../crypto/crypto.types";
import { decryptEnvelope, encryptPayload } from "../crypto/encryption.service";
import { decodePayload, encodePayload } from "../vault/vault-parser";
import { validatePayload } from "../vault/vault-schema";
import { removeExpired } from "../vault/vault-trash";
import type { VaultPayload } from "../vault/vault.types";

export interface EncryptedRevision {
  readonly envelope: VaultEnvelope;
  readonly revision: number;
}

/**
 * Holds the key and the decrypted records while a vault is unlocked.
 * The key is private: nothing outside this class can read it.
 */
export class VaultSession {
  #vaultKey: VaultKey;
  #payload: VaultPayload;
  #revision = 0;
  #savedRevision: number;

  constructor(vaultKey: VaultKey, payload: VaultPayload, isSaved: boolean) {
    this.#vaultKey = vaultKey;
    this.#payload = payload;
    this.#savedRevision = isSaved ? 0 : -1;
  }

  static async open(
    vaultKey: VaultKey,
    envelope: VaultEnvelope,
    isSaved: boolean,
  ): Promise<VaultSession> {
    const bytes = await decryptEnvelope(vaultKey.key, envelope);
    try {
      return new VaultSession(vaultKey, removeExpired(decodePayload(bytes)), isSaved);
    } finally {
      bytes.fill(0);
    }
  }

  get payload(): VaultPayload {
    return this.#payload;
  }

  get isDirty(): boolean {
    return this.#revision !== this.#savedRevision;
  }

  /** The salt and the settings of the key. They are not secret. */
  get kdf(): KdfConfig {
    return this.#vaultKey.kdf;
  }

  /** Keys cannot be read, so this checks whether one can decrypt what the other encrypted. */
  async hasSameKey(candidate: VaultKey): Promise<boolean> {
    const probe = await encryptPayload(this.#vaultKey, new Uint8Array(1));
    try {
      await decryptEnvelope(candidate.key, probe);
      return true;
    } catch {
      return false;
    }
  }

  /** The records are encrypted with the new key from the next save on. */
  replaceKey(vaultKey: VaultKey): void {
    this.#vaultKey = vaultKey;
    this.#revision++;
  }

  /** Invalid changes throw and leave the current records untouched. */
  update(change: (payload: VaultPayload) => VaultPayload): void {
    this.#payload = validatePayload(change(this.#payload));
    this.#revision++;
  }

  /**
   * Encrypts everything, then decrypts the result to prove it can be opened again.
   * A backup date is written to the result only, until recordBackup() confirms it.
   */
  async encrypt(backupAt?: string): Promise<EncryptedRevision> {
    const revision = this.#revision;
    const bytes = encodePayload(
      backupAt ? { ...this.#payload, lastBackupAt: backupAt } : this.#payload,
    );
    try {
      const envelope = await encryptPayload(this.#vaultKey, bytes);
      const check = await decryptEnvelope(this.#vaultKey.key, envelope);
      const isIdentical =
        check.length === bytes.length && check.every((byte, i) => byte === bytes[i]);
      check.fill(0);
      if (!isIdentical) throw new Error("Encryption self-check failed");
      return { envelope, revision };
    } finally {
      bytes.fill(0);
    }
  }

  /** The opened file does not have the new date yet, unless the backup is that file. */
  recordBackup(backupAt: string, isInFile: boolean): void {
    this.#payload = { ...this.#payload, lastBackupAt: backupAt };
    if (!isInFile) this.#revision++;
  }

  /** Changes made after this revision was encrypted stay unsaved. */
  markSaved(revision: number): void {
    this.#savedRevision = revision;
  }
}
