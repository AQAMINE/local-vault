import { useState } from "react";
import { IconButton } from "../../../components/common/Button";
import type { OldPassword, PasswordRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagList } from "../../tags/components/TagList";
import { normalizeUrl } from "../password.validation";
import { PasswordHistory } from "./PasswordHistory";
import { PasswordIcon } from "./PasswordIcon";
import styles from "./PasswordSection.module.css";

export interface PasswordItemProps {
  record: PasswordRecord;
  onCopy: (text: string, label: string) => void;
  onToggleFavorite: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRestore: (old: OldPassword) => void;
}

export function PasswordItem(props: PasswordItemProps) {
  const { record, onCopy, onToggleFavorite, onEdit, onDelete, onRestore } = props;
  const t = useTexts();
  const [isVisible, setIsVisible] = useState(false);
  // Checked again here, because the address may come from an imported file.
  const link = record.url && normalizeUrl(record.url);

  return (
    <li className={styles.item} aria-label={record.title}>
      <PasswordIcon icon={record.icon} title={record.title} />
      <div className={styles.names}>
        <h2 className={styles.name}>
          <bdi>{record.title}</bdi>
        </h2>
        <p className={styles.details}>
          {record.username && <bdi dir="ltr">{record.username}</bdi>}
          {link ? (
            <a dir="ltr" href={link} target="_blank" rel="noopener noreferrer">
              {new URL(link).host}
            </a>
          ) : (
            record.url && <bdi dir="ltr">{record.url}</bdi>
          )}
        </p>
        <TagList tags={record.tags} />
      </div>
      <div className={styles.secret}>
        {/* The mask has a fixed length, so it does not reveal the real one. */}
        <code className={styles.password}>
          <bdi dir="ltr">{isVisible ? record.password : "••••••••"}</bdi>
        </code>
        <IconButton
          icon={isVisible ? "eye-off" : "eye"}
          label={isVisible ? t.passwords.hidePassword : t.passwords.showPassword}
          onClick={() => setIsVisible(!isVisible)}
        />
        <IconButton
          icon="copy"
          label={t.passwords.copyPassword}
          onClick={() => onCopy(record.password, t.passwords.password)}
        />
      </div>
      <div className={styles.actions}>
        <IconButton
          icon="star"
          label={t.passwords.favorite}
          isFilled={record.favorite}
          aria-pressed={record.favorite}
          onClick={onToggleFavorite}
        />
        {record.username && (
          <IconButton
            icon="user-round"
            label={t.passwords.copyUsername}
            onClick={() => onCopy(record.username, t.passwords.username)}
          />
        )}
        <IconButton icon="pencil" label={t.common.edit} onClick={onEdit} />
        <IconButton icon="trash-2" label={t.common.delete} tone="danger" onClick={onDelete} />
      </div>
      {record.notes && (
        <details className={styles.notes}>
          <summary>{t.common.notes}</summary>
          <p>{record.notes}</p>
        </details>
      )}
      {record.history.length > 0 && (
        <PasswordHistory history={record.history} onCopy={onCopy} onRestore={onRestore} />
      )}
    </li>
  );
}
