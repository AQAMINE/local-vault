import { MAX_FIELD_CHARS, MAX_NOTES_CHARS } from "../../core/vault/vault-schema";
import type { PasswordInput, PasswordInputErrors } from "./password.types";

/**
 * Returns a normalized http or https address, or null for anything else.
 * This is what keeps "javascript:" addresses out of links.
 */
export function normalizeUrl(text: string): string | null {
  const trimmed = text.trim();
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed) && !/^[^/:]+:\d+(\/|$)/.test(trimmed);
  try {
    const url = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function validatePasswordInput(input: PasswordInput): PasswordInputErrors {
  const errors: PasswordInputErrors = {};

  for (const field of ["title", "url", "username", "password"] as const) {
    if (input[field].length > MAX_FIELD_CHARS) errors[field] = "This is too long.";
  }
  if (input.notes.length > MAX_NOTES_CHARS) errors.notes = "This is too long.";

  if (input.title.trim() === "") errors.title = "Enter a title.";
  if (input.password === "") errors.password = "Enter a password.";
  if (input.url.trim() !== "") {
    const url = normalizeUrl(input.url);
    if (url === null) errors.url = "Enter a valid web address, such as https://example.com.";
    else if (url.length > MAX_FIELD_CHARS) errors.url = "This is too long.";
  }
  return errors;
}
