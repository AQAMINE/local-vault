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

/** Accepts 05/31, 05/2031 and also 0531, because a number keyboard has no slash. */
export function parseExpiry(text: string): { month: number; year: number } | null {
  const parts = /^(\d{1,2})\s*[/.-]\s*(\d{2}|\d{4})$|^(\d{2})(\d{2}|\d{4})$/.exec(text.trim());
  if (!parts) return null;
  const month = Number(parts[1] ?? parts[3]);
  const typed = Number(parts[2] ?? parts[4]);
  const year = typed < 100 ? 2000 + typed : typed;
  return month >= 1 && month <= 12 && year >= 2000 && year <= 2100 ? { month, year } : null;
}

/** Returns the checked values, or the errors to show. */
export function parseCardInput(
  input: CardInput,
): { details: CardDetails } | { errors: CardInputErrors } {
  const holderName = input.holderName.trim();
  const cardNumber = parseCardNumber(input.cardNumber);
  const expiry = parseExpiry(input.expiry);
  const securityCode = input.securityCode.trim();

  const errors: CardInputErrors = {};
  if (holderName === "") errors.holderName = "holderMissing";
  if (holderName.length > MAX_FIELD_CHARS) errors.holderName = "tooLong";
  if (cardNumber === null) errors.cardNumber = "cardNumberInvalid";
  if (expiry === null) errors.expiry = "expiryInvalid";
  if (!/^(\d{3,4})?$/.test(securityCode)) errors.securityCode = "securityCodeInvalid";
  if (input.notes.length > MAX_NOTES_CHARS) errors.notes = "tooLong";

  if (cardNumber === null || expiry === null || Object.keys(errors).length > 0) {
    return { errors };
  }
  return {
    details: {
      holderName,
      cardNumber,
      expiryMonth: expiry.month,
      expiryYear: expiry.year,
      securityCode,
      color: input.color,
      notes: input.notes,
      tags: input.tags,
    },
  };
}
