import { useState } from "react";
import { FormDialog } from "../common/FormDialog";
import { Notice } from "../common/Notice";
import { TextField } from "../common/TextField";

interface Props {
  fileName: string;
  isBusy: boolean;
  /** Why the vault is locked, if it locked by itself. */
  notice: string | null;
  /** True if the unsaved changes include a new master password. */
  needsNewPassword: boolean;
  /** Returns an error message, or null when the vault is open. */
  onUnlock: (masterPassword: string) => Promise<string | null>;
  onClose: () => void;
}

export function UnlockDialog(props: Props) {
  const { fileName, isBusy, notice, needsNewPassword, onUnlock, onClose } = props;
  const [error, setError] = useState<string | null>(null);

  async function submit(fields: FormData) {
    const password = String(fields.get("password"));
    if (!password) {
      setError("Type your master password.");
      return;
    }
    setError(null);
    setError(await onUnlock(password));
  }

  return (
    <FormDialog
      title="Unlock vault"
      icon="lock"
      description={fileName}
      submitLabel="Unlock"
      submitIcon="lock-open"
      isBusy={isBusy}
      error={error}
      clearsOnSubmit
      onSubmit={(fields) => void submit(fields)}
      onClose={onClose}
    >
      {notice && <Notice tone="info">{notice}</Notice>}
      {needsNewPassword && (
        <Notice tone="warning">You changed the master password, so use the new one.</Notice>
      )}
      <TextField
        name="password"
        label="Master password"
        icon="key-round"
        isSecret
        data-autofocus
      />
    </FormDialog>
  );
}
