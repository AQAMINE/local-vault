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
  readonly tags: readonly string[];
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
  /** The 3 or 4 digits printed on the card (CVV), or "" if the user did not store them. */
  readonly securityCode: string;
  /** The background, such as "#1f56c5", or "" for a drawing. */
  readonly color: string;
  readonly notes: string;
  readonly tags: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** Any secret text, such as a Wi-Fi code or a licence key. */
export interface SecureNoteRecord {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  /** Such as "#1f56c5", or "" for none. */
  readonly color: string;
  readonly tags: readonly string[];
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
  readonly schemaVersion: 7;
  readonly passwords: readonly PasswordRecord[];
  readonly creditCards: readonly CreditCardRecord[];
  readonly secureNotes: readonly SecureNoteRecord[];
  /** The newest first. */
  readonly deletedPasswords: readonly Deleted<PasswordRecord>[];
  readonly deletedCards: readonly Deleted<CreditCardRecord>[];
  readonly deletedNotes: readonly Deleted<SecureNoteRecord>[];
  /** When the user last confirmed that a copy is in a safe place. */
  readonly lastBackupAt: string | null;
}

export type VaultErrorCode =
  | "INVALID_FILE"
  | "FILE_TOO_LARGE"
  | "INVALID_PAYLOAD"
  | "UNSUPPORTED_SCHEMA"
  | "WEAK_PASSWORD"
  | "WRONG_PASSWORD"
  | "SAME_PASSWORD"
  | "WRONG_STATE"
  | "BUSY"
  | "CANCELLED"
  | "UNSAVED_CHANGES"
  | "FILE_CHANGED"
  | "SAVE_FAILED";

/** Carries only a code, so it can never contain a secret. The texts are in src/i18n. */
export class VaultError extends Error {
  readonly code: VaultErrorCode;

  constructor(code: VaultErrorCode) {
    super(code);
    this.name = "VaultError";
    this.code = code;
  }
}
