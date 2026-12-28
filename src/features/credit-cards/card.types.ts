import type { CreditCardRecord } from "../../core/vault/vault.types";

/** The text fields of the form, exactly as typed. */
export type CardInput = Readonly<
  Record<"holderName" | "cardNumber" | "expiryMonth" | "expiryYear" | "notes", string>
>;

export type CardInputErrors = Partial<Record<keyof CardInput, string>>;

/** Checked values, ready to store. */
export type CardDetails = Omit<CreditCardRecord, "id" | "createdAt" | "updatedAt">;
