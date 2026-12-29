import { useState } from "react";
import { useTexts } from "../../i18n/LanguageProvider";
import { FormDialog } from "../common/FormDialog";
import { Notice } from "../common/Notice";
import { findNewPasswordError, NewPasswordFields } from "./NewPasswordFields";
import styles from "./VaultDialogs.module.css";

interface Props {
  isBusy: boolean;
  /** Returns an error message, or null when the vault was created. */
  onCreate: (masterPassword: string) => Promise<string | null>;
  onClose: () => void;
}

export function CreateVaultDialog({ isBusy, onCreate, onClose }: Props) {
  const t = useTexts();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  async function submit(fields: FormData) {
    setAttempt(attempt + 1);
    const problem =
      findNewPasswordError(fields, t) ??
      (fields.has("understood") ? null : t.masterPassword.tickBox);
    setError(problem);
    if (!problem) setError(await onCreate(String(fields.get("password"))));
  }

  return (
    <FormDialog
      title={t.masterPassword.createTitle}
      icon="shield-check"
      description={t.masterPassword.createText}
      submitLabel={t.masterPassword.createAction}
      submitIcon="lock"
      isBusy={isBusy}
      error={error}
      clearsOnSubmit
      onSubmit={(fields) => void submit(fields)}
      onClose={onClose}
    >
      <NewPasswordFields key={attempt} hasFocus />
      <Notice tone="warning" title={t.masterPassword.warningTitle}>
        {t.masterPassword.warningText}
      </Notice>
      <label className={styles.agree}>
        <input type="checkbox" name="understood" />
        <span>{t.masterPassword.understood}</span>
      </label>
    </FormDialog>
  );
}
