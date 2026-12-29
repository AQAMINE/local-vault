import type { SecureNoteRecord } from "../../core/vault/vault.types";
import type { FieldError } from "../../i18n/en";

/** The fields of the form, exactly as typed. */
export type NoteInput = Pick<SecureNoteRecord, "title" | "content" | "tags">;

export type NoteInputErrors = Partial<Record<keyof NoteInput, FieldError>>;
