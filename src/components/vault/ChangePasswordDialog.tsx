import { useState } from "react";
import { FormDialog } from "../common/FormDialog";
import { Notice } from "../common/Notice";
import { TextField } from "../common/TextField";
import { findNewPasswordError, NewPasswordFields } from "./NewPasswordFields";

interface Props {
  isBusy: boolean;
  /** Returns an error message, or null when the password was changed. */
  onChange: (current: string, next: string) => Promise<string | null>;
  onClose: () => void;
}

export function ChangePasswordDialog({ isBusy, onChange, onClose }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  async function submit(fields: FormData) {
    setAttempt(attempt + 1);
    const current = String(fields.get("current"));
    const problem = current ? findNewPasswordError(fields) : "Type your current master password.";
    setError(problem);
    if (!problem) setError(await onChange(current, String(fields.get("password"))));
  }

  return (
    <FormDialog
      title="Change master password"
      icon="key-round"
      submitLabel="Change password"
      isBusy={isBusy}
      error={error}
      clearsOnSubmit
      onSubmit={(fields) => void submit(fields)}
      onClose={onClose}
    >
      <TextField
        name="current"
        label="Current master password"
        icon="lock"
        isSecret
        data-autofocus
      />
      <NewPasswordFields key={attempt} />
      <Notice tone="warning" title="Old copies keep the old password">
        Backups and exported copies of this vault still open with the old password. Save, make a new
        backup, then delete the old copies. The new password cannot be recovered either.
      </Notice>
    </FormDialog>
  );
}
