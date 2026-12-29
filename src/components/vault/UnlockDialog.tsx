import { useState } from "react";
import { useTexts } from "../../i18n/LanguageProvider";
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
  const t = useTexts();
  const [error, setError] = useState<string | null>(null);

  async function submit(fields: FormData) {
    const password = String(fields.get("password"));
    if (!password) {
      setError(t.masterPassword.empty);
      return;
    }
    setError(null);
    setError(await onUnlock(password));
  }

  return (
    <FormDialog
      title={t.masterPassword.unlockTitle}
      icon="lock"
      description={<bdi>{fileName}</bdi>}
      submitLabel={t.start.unlock}
      submitIcon="lock-open"
      isBusy={isBusy}
      error={error}
      clearsOnSubmit
      onSubmit={(fields) => void submit(fields)}
      onClose={onClose}
    >
      {notice && <Notice tone="info">{notice}</Notice>}
      {needsNewPassword && <Notice tone="warning">{t.masterPassword.changedNotice}</Notice>}
      <TextField
        name="password"
        label={t.masterPassword.field}
        icon="key-round"
        isSecret
        data-autofocus
      />
    </FormDialog>
  );
}
