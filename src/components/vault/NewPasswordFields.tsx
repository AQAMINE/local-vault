import { type FormEvent, type ReactNode, useState } from "react";
import {
  checkMasterPassword,
  type MasterPasswordCheck,
  MIN_MASTER_PASSWORD_CHARS,
} from "../../core/security/password-strength";
import type { Texts } from "../../i18n/en";
import { useTexts } from "../../i18n/LanguageProvider";
import { classes } from "../common/classes";
import { Icon } from "../common/Icon";
import { TextField } from "../common/TextField";
import styles from "./VaultDialogs.module.css";

const readFields = (fields: FormData) => ({
  password: String(fields.get("password")),
  confirmation: String(fields.get("confirmation")),
});

/** Returns what is wrong with the two fields, or null. */
export function findNewPasswordError(fields: FormData, t: Texts): string | null {
  const { password, confirmation } = readFields(fields);
  const { isLongEnough, isStrong, advice } = checkMasterPassword(password);
  if (!isLongEnough) return t.masterPassword.tooShort(MIN_MASTER_PASSWORD_CHARS);
  if (!isStrong) return `${t.masterPassword.tooEasy} ${t.advice[advice]}`;
  if (password !== confirmation) return t.masterPassword.different;
  return null;
}

/** Change the key of this component to start again with empty fields. */
export function NewPasswordFields({ hasFocus = false }: { hasFocus?: boolean }) {
  const t = useTexts();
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

  const level = t.masterPassword.levels[score];

  return (
    <div className={styles.group} onInput={update}>
      <TextField
        name="password"
        label={t.masterPassword.new}
        icon="key-round"
        isSecret
        data-autofocus={hasFocus || undefined}
      />
      {check && (
        <div className={classes(styles.strength, check.isStrong && styles.strong)}>
          <div
            role="meter"
            aria-label={t.masterPassword.strength}
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={score}
            aria-valuetext={level}
            className={styles.bars}
          >
            {[1, 2, 3, 4].map((step) => (
              <span key={step} className={classes(styles.bar, step <= score && styles.filled)} />
            ))}
          </div>
          <p>
            <strong>{level}.</strong>{" "}
            {check.isStrong ? t.masterPassword.strong : t.advice[check.advice]}
          </p>
        </div>
      )}
      <TextField name="confirmation" label={t.masterPassword.repeat} icon="key-round" isSecret />
      <ul className={styles.checks}>
        <Check isDone={check?.isLongEnough ?? false}>
          {t.masterPassword.minimum(MIN_MASTER_PASSWORD_CHARS)}
        </Check>
        <Check isDone={isMatching}>{t.masterPassword.same}</Check>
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
