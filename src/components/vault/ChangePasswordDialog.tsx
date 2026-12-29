import { useState } from "react";
import { useTexts } from "../../i18n/LanguageProvider";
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
  const t = useTexts();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  async function submit(fields: FormData) {
    setAttempt(attempt + 1);
    const current = String(fields.get("current"));
    const problem = current ? findNewPasswordError(fields, t) : t.masterPassword.currentEmpty;
    setError(problem);
    if (!problem) setError(await onChange(current, String(fields.get("password"))));
  }

  return (
    <FormDialog
      title={t.masterPassword.changeTitle}
      icon="key-round"
      submitLabel={t.masterPassword.changeAction}
      isBusy={isBusy}
      error={error}
      clearsOnSubmit
      onSubmit={(fields) => void submit(fields)}
      onClose={onClose}
    >
      <TextField
        name="current"
        label={t.masterPassword.current}
        icon="lock"
        isSecret
        data-autofocus
      />
      <NewPasswordFields key={attempt} />
      <Notice tone="warning" title={t.masterPassword.oldCopiesTitle}>
        {t.masterPassword.oldCopiesText}
      </Notice>
    </FormDialog>
  );
}
