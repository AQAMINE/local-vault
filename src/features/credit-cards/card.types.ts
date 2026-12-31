import type { CreditCardRecord } from "../../core/vault/vault.types";
import type { FieldError } from "../../i18n/en";

/** The text fields of the form, exactly as typed. */
export type CardInput = Readonly<
  Record<"holderName" | "cardNumber" | "expiryMonth" | "expiryYear" | "notes", string>
> &
  Pick<CreditCardRecord, "color" | "tags">;

export type CardInputErrors = Partial<Record<keyof CardInput, FieldError>>;

/** Checked values, ready to store. */
export type CardDetails = Omit<CreditCardRecord, "id" | "createdAt" | "updatedAt">;
