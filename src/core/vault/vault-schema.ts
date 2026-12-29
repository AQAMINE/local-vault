import { hasExactKeys } from "../crypto/envelope-validator";
import {
  type CreditCardRecord,
  type PasswordRecord,
  VaultError,
  type VaultPayload,
} from "./vault.types";

export const MAX_RECORDS = 10_000;
export const MAX_FIELD_CHARS = 2_000;
export const MAX_NOTES_CHARS = 20_000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Only the form is checked: an unknown icon is shown as the first letter. */
const ICON = /^[a-z0-9-]{0,40}$/;
const CARD_NUMBER = /^\d{12,19}$/;

export function createEmptyPayload(): VaultPayload {
  return { schemaVersion: 2, passwords: [], creditCards: [] };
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

function parsePassword(value: unknown): PasswordRecord {
  if (
    !hasExactKeys(value, [
      "id",
      "title",
      "icon",
      "url",
      "username",
      "password",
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

function parseRecords<T extends { readonly id: string }>(
  value: unknown,
  parse: (record: unknown) => T,
): T[] {
  if (!Array.isArray(value) || value.length > MAX_RECORDS) return invalid();
  const records = value.map(parse);
  if (new Set(records.map((record) => record.id)).size !== records.length) return invalid();
  return records;
}

/** Checks a decrypted payload and returns a clean copy of it. */
export function validatePayload(value: unknown): VaultPayload {
  if (
    !hasExactKeys(value, ["schemaVersion", "passwords", "creditCards"]) ||
    value.schemaVersion !== 2
  ) {
    return invalid();
  }
  return {
    schemaVersion: 2,
    passwords: parseRecords(value.passwords, parsePassword),
    creditCards: parseRecords(value.creditCards, parseCreditCard),
  };
}
