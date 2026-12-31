import { MAX_FIELD_CHARS, MAX_NOTES_CHARS } from "../../../core/vault/vault-schema";
import type { SecureNoteRecord, VaultPayload } from "../../../core/vault/vault.types";
import { type ListFilter, matchesFilter } from "../../tags/tags";
import type { NoteInput, NoteInputErrors } from "../note.types";

type Change = (payload: VaultPayload) => VaultPayload;

export function validateNoteInput({ title, content }: NoteInput): NoteInputErrors {
  const errors: NoteInputErrors = {};
  if (title.trim() === "") errors.title = "titleMissing";
  else if (title.length > MAX_FIELD_CHARS) errors.title = "tooLong";
  if (content.trim() === "") errors.content = "contentMissing";
  else if (content.length > MAX_NOTES_CHARS) errors.content = "tooLong";
  return errors;
}

/** The secret text is kept exactly as typed, including spaces. */
const clean = ({ title, content, color, tags }: NoteInput): NoteInput => ({
  title: title.trim(),
  content,
  color,
  tags,
});

/** Call validateNoteInput() first. */
export function addNote(input: NoteInput): Change {
  const now = new Date().toISOString();
  const record: SecureNoteRecord = {
    ...clean(input),
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  return (payload) => ({ ...payload, secureNotes: [...payload.secureNotes, record] });
}

/** Keeps the id and the creation date. */
export function editNote(id: string, input: NoteInput): Change {
  const updatedAt = new Date().toISOString();
  return (payload) => ({
    ...payload,
    secureNotes: payload.secureNotes.map((record) =>
      record.id === id ? { ...record, ...clean(input), updatedAt } : record,
    ),
  });
}

/** Searches the title and the tags. The secret text stays out, because a match would reveal it. */
export function findNotes(
  records: readonly SecureNoteRecord[],
  query: string,
  filter: ListFilter,
): SecureNoteRecord[] {
  const text = query.trim().toLowerCase();
  return records
    .filter((record) => matchesFilter(record, filter))
    .filter(({ title, tags }) => [title, ...tags].some((one) => one.toLowerCase().includes(text)))
    .sort((a, b) => a.title.localeCompare(b.title));
}
