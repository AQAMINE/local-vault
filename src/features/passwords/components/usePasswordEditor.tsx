import type { ReactNode } from "react";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { EditorProps } from "../../section.types";
import { useEditing } from "../../useEditing";
import type { PasswordInput } from "../password.types";
import { addPassword, editPassword } from "../services/password.service";
import { PasswordForm } from "./PasswordForm";

export type PasswordEditorProps = EditorProps<PasswordRecord>;

/** Returns a function that opens the form, for an id or "new", and the form to render. */
export function usePasswordEditor(props: PasswordEditorProps): [(id: string) => void, ReactNode] {
  const { records, knownTags, onChange, onNotify, onEditingChange } = props;
  const t = useTexts();
  const { edited, isEditing, setEditing } = useEditing(records, onEditingChange);

  function submit(input: PasswordInput) {
    if (!onChange(edited ? editPassword(edited.id, input) : addPassword(input))) return;
    setEditing(null);
    onNotify("success", edited ? t.passwords.updated : t.passwords.added);
  }

  const form = isEditing && (
    <PasswordForm
      record={edited}
      knownTags={knownTags}
      onSubmit={submit}
      onCancel={() => setEditing(null)}
    />
  );
  return [setEditing, form];
}
