import { useState } from "react";
import { IconButton } from "../../../components/common/Button";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { normalizeUrl } from "../password.validation";
import styles from "./PasswordSection.module.css";

interface Props {
  record: PasswordRecord;
  onCopy: (text: string, label: string) => void;
  onToggleFavorite: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function PasswordItem({ record, onCopy, onToggleFavorite, onEdit, onDelete }: Props) {
  const [isVisible, setIsVisible] = useState(false);
  // Checked again here, because the address may come from an imported file.
  const link = record.url && normalizeUrl(record.url);

  return (
    <li className={styles.item} aria-label={record.title}>
      <span className={styles.avatar} aria-hidden="true">
        {[...record.title][0]?.toUpperCase()}
      </span>
      <div className={styles.names}>
        <h2 className={styles.name}>{record.title}</h2>
        <p className={styles.details}>
          {record.username && <span>{record.username}</span>}
          {link ? (
            <a href={link} target="_blank" rel="noopener noreferrer">
              {new URL(link).host}
            </a>
          ) : (
            record.url && <span>{record.url}</span>
          )}
        </p>
      </div>
      <div className={styles.secret}>
        {/* The mask has a fixed length, so it does not reveal the real one. */}
        <code className={styles.password}>{isVisible ? record.password : "••••••••"}</code>
        <IconButton
          icon={isVisible ? "eye-off" : "eye"}
          label={isVisible ? "Hide password" : "Show password"}
          onClick={() => setIsVisible(!isVisible)}
        />
        <IconButton
          icon="copy"
          label="Copy password"
          onClick={() => onCopy(record.password, "Password")}
        />
      </div>
      <div className={styles.actions}>
        <IconButton
          icon="star"
          label="Favorite"
          isFilled={record.favorite}
          aria-pressed={record.favorite}
          onClick={onToggleFavorite}
        />
        {record.username && (
          <IconButton
            icon="user-round"
            label="Copy username"
            onClick={() => onCopy(record.username, "Username")}
          />
        )}
        <IconButton icon="pencil" label="Edit" onClick={onEdit} />
        <IconButton icon="trash-2" label="Delete" tone="danger" onClick={onDelete} />
      </div>
      {record.notes && (
        <details className={styles.notes}>
          <summary>Notes</summary>
          <p>{record.notes}</p>
        </details>
      )}
    </li>
  );
}
