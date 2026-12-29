import { hasExactKeys } from "../crypto/envelope-validator";
import {
  type CreditCardRecord,
  type Deleted,
  type OldPassword,
  type PasswordRecord,
  VaultError,
  type VaultPayload,
} from "./vault.types";

export const MAX_RECORDS = 10_000;
export const MAX_FIELD_CHARS = 2_000;
export const MAX_NOTES_CHARS = 20_000;
export const MAX_OLD_PASSWORDS = 10;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Only the form is checked: an unknown icon is shown as the first letter. */
const ICON = /^[a-z0-9-]{0,40}$/;
const CARD_NUMBER = /^\d{12,19}$/;

export function createEmptyPayload(): VaultPayload {
  return {
    schemaVersion: 3,
    passwords: [],
    creditCards: [],
    deletedPasswords: [],
    deletedCards: [],
    lastBackupAt: null,
  };
}

function invalid(): never {
  throw new VaultError("INVALID_PAYLOAD");
}

function text(value: unknown, maxChars = MAX_FIELD_CHARS): string {
  return typeof value === "string" && value.length <= maxChars ? value : invalid();
}

function matching(value: unknown, pattern: RegExp): string {
  return typeof value === "string" && pattern.test(value) ? value : invalid();
}

function integer(value: unknown, min: number, max: number): number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
    ? value
    : invalid();
}

function timestamp(value: unknown): string {
  if (typeof value !== "string") return invalid();
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString() === value ? value : invalid();
}

function parseOldPassword(value: unknown): OldPassword {
  if (!hasExactKeys(value, ["password", "replacedAt"])) return invalid();
  return { password: text(value.password), replacedAt: timestamp(value.replacedAt) };
}

function list<T>(value: unknown, maxLength: number, parse: (item: unknown) => T): T[] {
  return Array.isArray(value) && value.length <= maxLength ? value.map(parse) : invalid();
}

function parsePassword(value: unknown): PasswordRecord {
  if (
    !hasExactKeys(value, [
      "id",
      "title",
      "icon",
      "url",
      "username",
      "password",
      "passwordChangedAt",
      "history",
      "notes",
      "favorite",
      "createdAt",
      "updatedAt",
    ]) ||
    typeof value.favorite !== "boolean"
  ) {
    return invalid();
  }
  return {
    id: matching(value.id, UUID),
    title: text(value.title),
    icon: matching(value.icon, ICON),
    url: text(value.url),
    username: text(value.username),
    password: text(value.password),
    passwordChangedAt: timestamp(value.passwordChangedAt),
    history: list(value.history, MAX_OLD_PASSWORDS, parseOldPassword),
    notes: text(value.notes, MAX_NOTES_CHARS),
    favorite: value.favorite,
    createdAt: timestamp(value.createdAt),
    updatedAt: timestamp(value.updatedAt),
  };
}

/** The exact key list also guarantees that a CVV or PIN can never be stored. */
function parseCreditCard(value: unknown): CreditCardRecord {
  if (
    !hasExactKeys(value, [
      "id",
      "holderName",
      "cardNumber",
      "expiryMonth",
      "expiryYear",
      "notes",
      "createdAt",
      "updatedAt",
    ])
  ) {
    return invalid();
  }
  return {
    id: matching(value.id, UUID),
    holderName: text(value.holderName),
    cardNumber: matching(value.cardNumber, CARD_NUMBER),
    expiryMonth: integer(value.expiryMonth, 1, 12),
    expiryYear: integer(value.expiryYear, 2000, 2100),
    notes: text(value.notes, MAX_NOTES_CHARS),
    createdAt: timestamp(value.createdAt),
    updatedAt: timestamp(value.updatedAt),
  };
}

const parseDeleted =
  <T>(parse: (record: unknown) => T) =>
  (value: unknown): Deleted<T> =>
    hasExactKeys(value, ["deletedAt", "record"])
      ? { deletedAt: timestamp(value.deletedAt), record: parse(value.record) }
      : invalid();

function requireUniqueIds(records: readonly { readonly id: string }[]): void {
  if (new Set(records.map(({ id }) => id)).size !== records.length) invalid();
}

/** Checks a decrypted payload and returns a clean copy of it. */
export function validatePayload(value: unknown): VaultPayload {
  if (
    !hasExactKeys(value, [
      "schemaVersion",
      "passwords",
      "creditCards",
      "deletedPasswords",
      "deletedCards",
      "lastBackupAt",
    ]) ||
    value.schemaVersion !== 3
  ) {
    return invalid();
  }
  const payload: VaultPayload = {
    schemaVersion: 3,
    passwords: list(value.passwords, MAX_RECORDS, parsePassword),
    creditCards: list(value.creditCards, MAX_RECORDS, parseCreditCard),
    deletedPasswords: list(value.deletedPasswords, MAX_RECORDS, parseDeleted(parsePassword)),
    deletedCards: list(value.deletedCards, MAX_RECORDS, parseDeleted(parseCreditCard)),
    lastBackupAt: value.lastBackupAt === null ? null : timestamp(value.lastBackupAt),
  };
  // Also across the trash, so that restoring can never make two records with one id.
  requireUniqueIds([...payload.passwords, ...payload.deletedPasswords.map(({ record }) => record)]);
  requireUniqueIds([...payload.creditCards, ...payload.deletedCards.map(({ record }) => record)]);
  return payload;
}
