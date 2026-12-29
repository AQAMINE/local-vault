import { useState } from "react";
import { IconButton } from "../../../components/common/Button";
import type { OldPassword } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import styles from "./PasswordSection.module.css";

interface Props {
  history: readonly OldPassword[];
  onCopy: (text: string, label: string) => void;
  onRestore: (old: OldPassword) => void;
}

export function PasswordHistory({ history, onCopy, onRestore }: Props) {
  const t = useTexts();
  return (
    <details className={styles.notes}>
      <summary>{t.passwords.old(history.length)}</summary>
      <ul>
        {history.map((old, index) => (
          <OldPasswordRow
            key={`${old.replacedAt} ${index}`}
            old={old}
            onCopy={() => onCopy(old.password, t.passwords.oldPassword)}
            onRestore={() => onRestore(old)}
          />
        ))}
      </ul>
    </details>
  );
}

interface RowProps {
  old: OldPassword;
  onCopy: () => void;
  onRestore: () => void;
}

function OldPasswordRow({ old, onCopy, onRestore }: RowProps) {
  const t = useTexts();
  const [isVisible, setIsVisible] = useState(false);
  const date = new Date(old.replacedAt).toLocaleDateString(t.locale);
  return (
    <li className={styles.old} aria-label={t.passwords.replacedOn(date)}>
      <span className={styles.date}>{t.passwords.until(date)}</span>
      <code className={styles.password}>
        <bdi dir="ltr">{isVisible ? old.password : "••••••••"}</bdi>
      </code>
      <IconButton
        icon={isVisible ? "eye-off" : "eye"}
        label={isVisible ? t.passwords.hideOld : t.passwords.showOld}
        onClick={() => setIsVisible(!isVisible)}
      />
      <IconButton icon="copy" label={t.passwords.copyOld} onClick={onCopy} />
      <IconButton icon="rotate-ccw" label={t.passwords.useAgain} onClick={onRestore} />
    </li>
  );
}
