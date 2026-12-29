import { useState } from "react";
import { IconButton } from "../../../components/common/Button";
import type { OldPassword } from "../../../core/vault/vault.types";
import styles from "./PasswordSection.module.css";

interface Props {
  history: readonly OldPassword[];
  onCopy: (text: string, label: string) => void;
  onRestore: (old: OldPassword) => void;
}

export function PasswordHistory({ history, onCopy, onRestore }: Props) {
  return (
    <details className={styles.notes}>
      <summary>Old passwords ({history.length})</summary>
      <ul>
        {history.map((old, index) => (
          <OldPasswordRow
            key={`${old.replacedAt} ${index}`}
            old={old}
            onCopy={() => onCopy(old.password, "Old password")}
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
  const [isVisible, setIsVisible] = useState(false);
  const date = new Date(old.replacedAt).toLocaleDateString();
  return (
    <li className={styles.old} aria-label={`Replaced on ${date}`}>
      <span className={styles.date}>Until {date}</span>
      <code className={styles.password}>{isVisible ? old.password : "••••••••"}</code>
      <IconButton
        icon={isVisible ? "eye-off" : "eye"}
        label={isVisible ? "Hide old password" : "Show old password"}
        onClick={() => setIsVisible(!isVisible)}
      />
      <IconButton icon="copy" label="Copy old password" onClick={onCopy} />
      <IconButton icon="rotate-ccw" label="Use this password again" onClick={onRestore} />
    </li>
  );
}
