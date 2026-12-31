import { useState } from "react";
import { FormDialog } from "../../../components/common/FormDialog";
import { TextAreaField, TextField } from "../../../components/common/TextField";
import type { SecureNoteRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { ColorField } from "../../credit-cards/components/ColorField";
import { TagsField, TYPED_TAG } from "../../tags/components/TagsField";
import { addTags } from "../../tags/tags";
import type { NoteInput, NoteInputErrors } from "../note.types";
import { validateNoteInput } from "../services/note.service";

interface Props {
  /** Null when adding a new note. */
  record: SecureNoteRecord | null;
  knownTags: readonly string[];
  onSubmit: (input: NoteInput) => void;
  onCancel: () => void;
}

export function NoteForm({ record, knownTags, onSubmit, onCancel }: Props) {
  const t = useTexts();
  const [errors, setErrors] = useState<NoteInputErrors>({});
  const [tags, setTags] = useState<readonly string[]>(record?.tags ?? []);
  const [color, setColor] = useState(record?.color ?? "");

  function submit(fields: FormData) {
    const read = (name: string) => String(fields.get(name) ?? "");
    const input: NoteInput = {
      title: read("title"),
      // Browsers send line breaks in the Windows style.
      content: read("content").replaceAll("\r\n", "\n"),
      color,
      tags: addTags(tags, read(TYPED_TAG), knownTags),
    };
    const found = validateNoteInput(input);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(input);
  }

  return (
    <FormDialog
      title={record ? t.notes.edit : t.notes.add}
      icon="notebook-text"
      description={t.notes.warning}
      submitLabel={record ? t.common.apply : t.common.add}
      protectsTyping
      onSubmit={submit}
      onClose={onCancel}
    >
      <TextField
        name="title"
        label={t.common.title}
        icon="sticky-note"
        placeholder={t.notes.titleHint}
        data-autofocus
        defaultValue={record?.title}
        error={errors.title}
      />
      <TextAreaField
        name="content"
        label={t.notes.content}
        rows={6}
        defaultValue={record?.content}
        error={errors.content}
      />
      <ColorField
        label={t.notes.color}
        noneLabel={t.notes.noColor}
        color={color}
        onChange={setColor}
      />
      <TagsField tags={tags} known={knownTags} onChange={setTags} />
    </FormDialog>
  );
}
