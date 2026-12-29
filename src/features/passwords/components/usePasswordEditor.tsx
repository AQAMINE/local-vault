import { type ReactNode, useEffect, useState } from "react";
import type { Notify } from "../../../components/common/Toast";
import type { PasswordRecord, VaultPayload } from "../../../core/vault/vault.types";
import type { PasswordInput } from "../password.types";
import { addPassword, editPassword } from "../services/password.service";
import { PasswordForm } from "./PasswordForm";

export interface PasswordEditorProps {
  records: readonly PasswordRecord[];
  /** Returns false if the vault refused the change. */
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onNotify: Notify;
  /** Tells the application that a form with unsaved text is open. */
  onEditingChange: (isEditing: boolean) => void;
}

/** Returns a function that opens the form, for an id or "new", and the form to render. */
export function usePasswordEditor(props: PasswordEditorProps): [(id: string) => void, ReactNode] {
  const { records, onChange, onNotify, onEditingChange } = props;
  const [editing, setEditing] = useState<string | null>(null);

  const isEditing = editing !== null;
  useEffect(() => {
    onEditingChange(isEditing);
    return () => onEditingChange(false);
  }, [isEditing, onEditingChange]);

  const edited = records.find(({ id }) => id === editing) ?? null;

  function submit(input: PasswordInput) {
    if (!onChange(edited ? editPassword(edited.id, input) : addPassword(input))) return;
    setEditing(null);
    const done = edited ? "Password updated" : "Password added";
    onNotify("success", `${done}. Save the vault to keep it.`);
  }

  const form = isEditing && (
    <PasswordForm record={edited} onSubmit={submit} onCancel={() => setEditing(null)} />
  );
  return [setEditing, form];
}
