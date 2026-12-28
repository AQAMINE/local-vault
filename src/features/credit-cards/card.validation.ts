import { MAX_FIELD_CHARS, MAX_NOTES_CHARS } from "../../core/vault/vault-schema";
import type { CardDetails, CardInput, CardInputErrors } from "./card.types";

/** The checksum that payment cards use to catch typing mistakes. */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const digit = Number(digits[digits.length - 1 - i]);
    const doubled = digit * 2;
    if (i % 2 === 0) sum += digit;
    else sum += doubled > 9 ? doubled - 9 : doubled;
  }
  return sum % 10 === 0;
}

/** Accepts spaces and dashes between digits. Returns null if the number is not valid. */
export function parseCardNumber(text: string): string | null {
  const digits = text.replace(/[\s-]/g, "");
  return /^\d{12,19}$/.test(digits) && !/^0+$/.test(digits) && passesLuhn(digits) ? digits : null;
}

function parseMonth(text: string): number | null {
  const month = /^\d{1,2}$/.test(text.trim()) ? Number(text) : 0;
  return month >= 1 && month <= 12 ? month : null;
}

/** Accepts 2030 or 30. */
function parseYear(text: string): number | null {
  const trimmed = text.trim();
  if (/^\d{2}$/.test(trimmed)) return 2000 + Number(trimmed);
  const year = /^\d{4}$/.test(trimmed) ? Number(trimmed) : 0;
  return year >= 2000 && year <= 2100 ? year : null;
}

/** Returns the checked values, or the errors to show. */
export function parseCardInput(
  input: CardInput,
): { details: CardDetails } | { errors: CardInputErrors } {
  const holderName = input.holderName.trim();
  const cardNumber = parseCardNumber(input.cardNumber);
  const expiryMonth = parseMonth(input.expiryMonth);
  const expiryYear = parseYear(input.expiryYear);

  const errors: CardInputErrors = {};
  if (holderName === "") errors.holderName = "Enter the name on the card.";
  if (holderName.length > MAX_FIELD_CHARS) errors.holderName = "This is too long.";
  if (cardNumber === null) errors.cardNumber = "This card number is not valid.";
  if (expiryMonth === null) errors.expiryMonth = "Enter a month from 1 to 12.";
  if (expiryYear === null) errors.expiryYear = "Enter a year, such as 2030.";
  if (input.notes.length > MAX_NOTES_CHARS) errors.notes = "This is too long.";

  if (
    cardNumber === null ||
    expiryMonth === null ||
    expiryYear === null ||
    Object.keys(errors).length > 0
  ) {
    return { errors };
  }
  return { details: { holderName, cardNumber, expiryMonth, expiryYear, notes: input.notes } };
}
