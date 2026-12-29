import type { PasswordRecord } from "../../core/vault/vault.types";

/** What the user types. The application manages the other fields. */
export type PasswordInput = Pick<
  PasswordRecord,
  "title" | "icon" | "url" | "username" | "password" | "notes"
>;

export type PasswordInputErrors = Partial<Record<keyof PasswordInput, string>>;
