import { useState } from "react";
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
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  async function submit(fields: FormData) {
    setAttempt(attempt + 1);
    const problem =
      findNewPasswordError(fields) ??
      (fields.has("understood")
        ? null
        : "Tick the box to confirm, then type your master password again.");
    setError(problem);
    if (!problem) setError(await onCreate(String(fields.get("password"))));
  }

  return (
    <FormDialog
      title="Create a new vault"
      icon="shield-check"
      description="Choose one master password. It opens everything in this vault."
      submitLabel="Create vault"
      submitIcon="lock"
      isBusy={isBusy}
      error={error}
      clearsOnSubmit
      onSubmit={(fields) => void submit(fields)}
      onClose={onClose}
    >
      <NewPasswordFields key={attempt} hasFocus />
      <Notice tone="warning" title="It cannot be recovered">
        Nobody can reset this password, not even this application. If you forget it, the vault can
        never be opened again.
      </Notice>
      <label className={styles.agree}>
        <input type="checkbox" name="understood" />
        <span>I understand, and I will keep my master password safe.</span>
      </label>
    </FormDialog>
  );
}
