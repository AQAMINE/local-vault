/** A password that was replaced, kept in case the change was a mistake. */
export interface OldPassword {
  readonly password: string;
  readonly replacedAt: string;
}

export interface PasswordRecord {
  readonly id: string;
  readonly title: string;
  /** The id of an icon of this application, or "" for the first letter of the title. */
  readonly icon: string;
  readonly url: string;
  readonly username: string;
  readonly password: string;
  /** When the password itself changed, not the other fields. */
  readonly passwordChangedAt: string;
  /** The newest first. */
  readonly history: readonly OldPassword[];
  readonly notes: string;
  readonly favorite: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreditCardRecord {
  readonly id: string;
  readonly holderName: string;
  readonly cardNumber: string;
  readonly expiryMonth: number;
  readonly expiryYear: number;
  readonly notes: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** A record in the trash. */
export interface Deleted<T> {
  readonly deletedAt: string;
  readonly record: T;
}

/** The decrypted content of a vault. */
export interface VaultPayload {
  readonly schemaVersion: 3;
  readonly passwords: readonly PasswordRecord[];
  readonly creditCards: readonly CreditCardRecord[];
  /** The newest first. */
  readonly deletedPasswords: readonly Deleted<PasswordRecord>[];
  readonly deletedCards: readonly Deleted<CreditCardRecord>[];
  /** When the user last confirmed that a copy is in a safe place. */
  readonly lastBackupAt: string | null;
}

const ERROR_MESSAGES = {
  INVALID_FILE: "This is not a valid vault file.",
  FILE_TOO_LARGE: "This file is too large to be a vault.",
  INVALID_PAYLOAD: "The vault content is not valid.",
  UNSUPPORTED_SCHEMA: "This vault was made by a newer version of the application.",
  WEAK_PASSWORD: "This master password is too short or too easy to guess.",
  WRONG_PASSWORD: "The current master password is wrong. Nothing was changed.",
  SAME_PASSWORD: "The new master password is the same as the current one.",
  WRONG_STATE: "This action is not available right now.",
  BUSY: "Another operation is still running.",
  CANCELLED: "The operation was cancelled.",
  UNSAVED_CHANGES: "The vault has unsaved changes.",
  FILE_CHANGED:
    "The file on disk changed after you opened it, so it was not overwritten. Use Save as instead.",
  SAVE_FAILED: "The vault could not be saved. Your changes are still open here.",
} as const;

export type VaultErrorCode = keyof typeof ERROR_MESSAGES;

/** Carries only a fixed message, so it can never contain a secret. */
export class VaultError extends Error {
  readonly code: VaultErrorCode;

  constructor(code: VaultErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "VaultError";
    this.code = code;
  }
}
