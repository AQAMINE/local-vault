import { type FormEvent, type ReactNode, useState } from "react";
import { MIN_MASTER_PASSWORD_CHARS } from "../../core/vault/vault-manager";
import { classes } from "../common/classes";
import { FormDialog } from "../common/FormDialog";
import { Icon } from "../common/Icon";
import { Notice } from "../common/Notice";
import { TextField } from "../common/TextField";
import styles from "./VaultDialogs.module.css";

interface Props {
  isBusy: boolean;
  /** Returns an error message, or null when the vault was created. */
  onCreate: (masterPassword: string) => Promise<string | null>;
  onClose: () => void;
}

const NOTHING_TYPED = { isLongEnough: false, isMatching: false };

function check(password: string, confirmation: string) {
  return {
    isLongEnough: password.length >= MIN_MASTER_PASSWORD_CHARS,
    isMatching: password !== "" && password === confirmation,
  };
}

export function CreateVaultDialog({ isBusy, onCreate, onClose }: Props) {
  // Only the results of the checks are kept here, never the password.
  const [checks, setChecks] = useState(NOTHING_TYPED);
  const [error, setError] = useState<string | null>(null);

  function updateChecks(event: FormEvent<HTMLElement>) {
    const { form } = event.target as HTMLInputElement;
    if (!form) return;
    const fields = new FormData(form);
    setChecks(check(String(fields.get("password")), String(fields.get("confirmation"))));
  }

  async function submit(fields: FormData) {
    const password = String(fields.get("password"));
    const { isLongEnough, isMatching } = check(password, String(fields.get("confirmation")));
    setChecks(NOTHING_TYPED);
    if (!isLongEnough) {
      setError(`Use at least ${MIN_MASTER_PASSWORD_CHARS} characters, then type both again.`);
    } else if (!isMatching) {
      setError("The two passwords are different. Type both again.");
    } else if (!fields.has("understood")) {
      setError("Tick the box to confirm, then type your master password again.");
    } else {
      setError(null);
      setError(await onCreate(password));
    }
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
      <div className={styles.group} onInput={updateChecks}>
        <TextField
          name="password"
          label="New master password"
          icon="key-round"
          isSecret
          data-autofocus
        />
        <TextField
          name="confirmation"
          label="Repeat it"
          icon="key-round"
          isSecret
        />
        <ul className={styles.checks}>
          <Check isDone={checks.isLongEnough}>
            At least {MIN_MASTER_PASSWORD_CHARS} characters
          </Check>
          <Check isDone={checks.isMatching}>Both are the same</Check>
        </ul>
      </div>
      <Notice tone="warning" title="You cannot change or recover it later">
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

function Check({ isDone, children }: { isDone: boolean; children: ReactNode }) {
  return (
    <li className={classes(styles.check, isDone && styles.done)}>
      <Icon name={isDone ? "circle-check" : "info"} size={16} />
      {children}
    </li>
  );
}
