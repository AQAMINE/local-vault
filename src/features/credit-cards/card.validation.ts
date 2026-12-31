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

/** A browser that fills in a card can put the whole date, such as 05/30, in the month field. */
function splitExpiry(input: CardInput): readonly [month: string, year: string] {
  const whole = /^\s*(\d{1,2})\s*[/-]\s*(\d{2}|\d{4})\s*$/.exec(input.expiryMonth);
  return whole?.[1] && whole[2] && input.expiryYear.trim() === ""
    ? [whole[1], whole[2]]
    : [input.expiryMonth, input.expiryYear];
}

/** Returns the checked values, or the errors to show. */
export function parseCardInput(
  input: CardInput,
): { details: CardDetails } | { errors: CardInputErrors } {
  const holderName = input.holderName.trim();
  const cardNumber = parseCardNumber(input.cardNumber);
  const [monthText, yearText] = splitExpiry(input);
  const expiryMonth = parseMonth(monthText);
  const expiryYear = parseYear(yearText);

  const errors: CardInputErrors = {};
  if (holderName === "") errors.holderName = "holderMissing";
  if (holderName.length > MAX_FIELD_CHARS) errors.holderName = "tooLong";
  if (cardNumber === null) errors.cardNumber = "cardNumberInvalid";
  if (expiryMonth === null) errors.expiryMonth = "monthInvalid";
  if (expiryYear === null) errors.expiryYear = "yearInvalid";
  if (input.notes.length > MAX_NOTES_CHARS) errors.notes = "tooLong";

  if (
    cardNumber === null ||
    expiryMonth === null ||
    expiryYear === null ||
    Object.keys(errors).length > 0
  ) {
    return { errors };
  }
  return {
    details: {
      holderName,
      cardNumber,
      expiryMonth,
      expiryYear,
      color: input.color,
      notes: input.notes,
      tags: input.tags,
    },
  };
}
