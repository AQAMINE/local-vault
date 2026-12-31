import type { CreditCardRecord, VaultPayload } from "../../../core/vault/vault.types";
import { type ListFilter, matchesFilter } from "../../tags/tags";
import type { CardDetails } from "../card.types";

type Change = (payload: VaultPayload) => VaultPayload;

export function addCard(details: CardDetails): Change {
  const now = new Date().toISOString();
  const record: CreditCardRecord = {
    ...details,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  return (payload) => ({ ...payload, creditCards: [...payload.creditCards, record] });
}

/** Keeps the id and the creation date. */
export function editCard(id: string, details: CardDetails): Change {
  const updatedAt = new Date().toISOString();
  return (payload) => ({
    ...payload,
    creditCards: payload.creditCards.map((record) =>
      record.id === id ? { ...record, ...details, updatedAt } : record,
    ),
  });
}

export const lastFour = (cardNumber: string) => cardNumber.slice(-4);

/** The mask has a fixed length, so it shows only the last four digits. */
export const maskCardNumber = (cardNumber: string) => `•••• •••• •••• ${lastFour(cardNumber)}`;

export const formatCardNumber = (cardNumber: string) => cardNumber.replace(/\d{4}(?=\d)/g, "$& ");

/** The network, from the first digits of the number, or null for another one. */
export function cardBrand(cardNumber: string): string | null {
  if (/^4/.test(cardNumber)) return "Visa";
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(cardNumber)) return "Mastercard";
  if (/^3[47]/.test(cardNumber)) return "American Express";
  if (/^(6011|64[4-9]|65)/.test(cardNumber)) return "Discover";
  return null;
}

/** Always gives the same card the same drawing, without storing anything. */
export function cardArt(id: string, count: number): number {
  return Number.parseInt(id.slice(0, 8), 16) % count;
}

/** Tells whether dark text is easier to read than white text on this color. */
export function isLightColor(color: string): boolean {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) =>
    Number.parseInt(color.slice(start, start + 2), 16),
  );
  return 0.299 * red + 0.587 * green + 0.114 * blue > 150;
}

export const formatExpiry = ({
  expiryMonth,
  expiryYear,
}: Pick<CreditCardRecord, "expiryMonth" | "expiryYear">) =>
  `${String(expiryMonth).padStart(2, "0")}/${expiryYear}`;

/** A card is valid until the end of its expiry month. */
export function isExpired(
  { expiryMonth, expiryYear }: Pick<CreditCardRecord, "expiryMonth" | "expiryYear">,
  today: Date = new Date(),
): boolean {
  return today >= new Date(expiryYear, expiryMonth, 1);
}

/** Searches the holder name, the notes, the tags and the last four digits, never the full number. */
export function findCards(
  records: readonly CreditCardRecord[],
  query: string,
  filter: ListFilter = "all",
): CreditCardRecord[] {
  const text = query.trim().toLowerCase();
  return records
    .filter((record) => matchesFilter(record, filter))
    .filter((record) =>
      [record.holderName, record.notes, lastFour(record.cardNumber), ...record.tags].some((field) =>
        field.toLowerCase().includes(text),
      ),
    )
    .sort((a, b) => a.holderName.localeCompare(b.holderName));
}
