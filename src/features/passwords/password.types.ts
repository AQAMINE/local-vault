import type { PasswordRecord } from "../../core/vault/vault.types";
import type { FieldError } from "../../i18n/en";

/** What the user types. The application manages the other fields. */
export type PasswordInput = Pick<
  PasswordRecord,
  "title" | "icon" | "url" | "username" | "password" | "notes" | "tags"
>;

export type PasswordInputErrors = Partial<Record<keyof PasswordInput, FieldError>>;
