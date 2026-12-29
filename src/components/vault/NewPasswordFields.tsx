import { type FormEvent, type ReactNode, useState } from "react";
import {
  checkMasterPassword,
  type MasterPasswordCheck,
  MIN_MASTER_PASSWORD_CHARS,
} from "../../core/security/password-strength";
import { classes } from "../common/classes";
import { Icon } from "../common/Icon";
import { TextField } from "../common/TextField";
import styles from "./VaultDialogs.module.css";

const LEVELS = ["Very weak", "Weak", "Weak", "Almost strong enough", "Strong"] as const;

const readFields = (fields: FormData) => ({
  password: String(fields.get("password")),
  confirmation: String(fields.get("confirmation")),
});

/** Returns what is wrong with the two fields, or null. */
export function findNewPasswordError(fields: FormData): string | null {
  const { password, confirmation } = readFields(fields);
  const { isLongEnough, isStrong, advice } = checkMasterPassword(password);
  if (!isLongEnough) {
    return `Use at least ${MIN_MASTER_PASSWORD_CHARS} characters, then type both again.`;
  }
  if (!isStrong) return `This password is too easy to guess. ${advice}`;
  if (password !== confirmation) return "The two passwords are different. Type both again.";
  return null;
}

/** Change the key of this component to start again with empty fields. */
export function NewPasswordFields({ hasFocus = false }: { hasFocus?: boolean }) {
  // Only the results of the checks are kept here, never the password.
  const [check, setCheck] = useState<MasterPasswordCheck | null>(null);
  const [isMatching, setIsMatching] = useState(false);

  function update(event: FormEvent<HTMLElement>) {
    const { form } = event.target as HTMLInputElement;
    if (!form) return;
    const { password, confirmation } = readFields(new FormData(form));
    setCheck(password ? checkMasterPassword(password) : null);
    setIsMatching(password !== "" && password === confirmation);
  }

  // A short password is never shown as strong, whatever the estimate says.
  const score = check ? (check.isLongEnough ? check.score : Math.min(check.score, 2)) : 0;

  return (
    <div className={styles.group} onInput={update}>
      <TextField
        name="password"
        label="New master password"
        icon="key-round"
        isSecret
        data-autofocus={hasFocus || undefined}
      />
      {check && (
        <div className={classes(styles.strength, check.isStrong && styles.strong)}>
          <div
            role="meter"
            aria-label="Password strength"
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={score}
            aria-valuetext={LEVELS[score]}
            className={styles.bars}
          >
            {[1, 2, 3, 4].map((step) => (
              <span key={step} className={classes(styles.bar, step <= score && styles.filled)} />
            ))}
          </div>
          <p>
            <strong>{LEVELS[score]}.</strong>{" "}
            {check.isStrong ? "This would take very long to guess." : check.advice}
          </p>
        </div>
      )}
      <TextField name="confirmation" label="Repeat it" icon="key-round" isSecret />
      <ul className={styles.checks}>
        <Check isDone={check?.isLongEnough ?? false}>
          At least {MIN_MASTER_PASSWORD_CHARS} characters
        </Check>
        <Check isDone={isMatching}>Both are the same</Check>
      </ul>
    </div>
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
