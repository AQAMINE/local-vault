import { useRef, useState } from "react";
import { FormDialog } from "../../../components/common/FormDialog";
import { TextAreaField, TextField } from "../../../components/common/TextField";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagsField, TYPED_TAG } from "../../tags/components/TagsField";
import { addTags } from "../../tags/tags";
import type { PasswordInput, PasswordInputErrors } from "../password.types";
import { validatePasswordInput } from "../password.validation";
import { IconField } from "./IconField";
import { IconPicker } from "./IconPicker";
import { PasswordGenerator } from "./PasswordGenerator";

interface Props {
  /** Null when adding a new password. */
  record: PasswordRecord | null;
  knownTags: readonly string[];
  onSubmit: (input: PasswordInput) => void;
  onCancel: () => void;
}

export function PasswordForm({ record, knownTags, onSubmit, onCancel }: Props) {
  const t = useTexts();
  const [errors, setErrors] = useState<PasswordInputErrors>({});
  const [title, setTitle] = useState(record?.title ?? "");
  const [icon, setIcon] = useState(record?.icon ?? "");
  const [tags, setTags] = useState<readonly string[]>(record?.tags ?? []);
  const [isPicking, setIsPicking] = useState(false);
  const passwordInput = useRef<HTMLInputElement>(null);

  function fillPassword(password: string) {
    const input = passwordInput.current;
    if (!input) return;
    input.value = password;
    markAsTyped();
  }

  /** Tells the window that the form has something that could be lost. */
  function markAsTyped() {
    passwordInput.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function pickIcon(id: string) {
    if (id !== icon) markAsTyped();
    setIcon(id);
    setIsPicking(false);
  }

  function submit(fields: FormData) {
    const read = (name: string) => String(fields.get(name) ?? "");
    const input: PasswordInput = {
      title: read("title"),
      icon,
      url: read("url"),
      username: read("username"),
      password: read("password"),
      notes: read("notes"),
      tags: addTags(tags, read(TYPED_TAG), knownTags),
    };
    const found = validatePasswordInput(input);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(input);
  }

  return (
    <>
      <FormDialog
        title={record ? t.passwords.edit : t.passwords.add}
        icon="key-round"
        submitLabel={record ? t.common.apply : t.common.add}
        protectsTyping
        onSubmit={submit}
        onClose={onCancel}
      >
        <TextField
          name="title"
          label={t.common.title}
          icon="sticky-note"
          placeholder={t.passwords.titleHint}
          data-autofocus
          defaultValue={record?.title}
          onChange={(event) => setTitle(event.target.value)}
          error={errors.title}
        />
        <IconField icon={icon} title={title} onChoose={() => setIsPicking(true)} />
        <TextField
          name="url"
          label={t.passwords.website}
          isLtr
          icon="globe"
          inputMode="url"
          placeholder="example.com"
          defaultValue={record?.url}
          error={errors.url}
        />
        <TextField
          name="username"
          label={t.passwords.username}
          isLtr
          icon="user-round"
          defaultValue={record?.username}
          error={errors.username}
        />
        <TextField
          ref={passwordInput}
          name="password"
          label={t.passwords.password}
          icon="key-round"
          isSecret
          defaultValue={record?.password}
          error={errors.password}
        />
        <PasswordGenerator onGenerate={fillPassword} />
        <TagsField tags={tags} known={knownTags} onChange={setTags} />
        <TextAreaField
          name="notes"
          label={t.common.notes}
          defaultValue={record?.notes}
          error={errors.notes}
        />
      </FormDialog>
      {isPicking && (
        <IconPicker
          value={icon}
          title={title}
          onPick={pickIcon}
          onClose={() => setIsPicking(false)}
        />
      )}
    </>
  );
}
