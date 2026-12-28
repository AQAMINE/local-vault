import { useState } from "react";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { normalizeUrl } from "../password.validation";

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
    <li aria-label={record.title}>
      <strong>{record.title}</strong>{" "}
      <button type="button" aria-pressed={record.favorite} onClick={onToggleFavorite}>
        {record.favorite ? "★ Favorite" : "☆ Favorite"}
      </button>
      <div>
        Website:{" "}
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer">
            {record.url}
          </a>
        ) : (
          record.url || "none"
        )}
      </div>
      <div>
        Username: {record.username || "none"}{" "}
        {record.username && (
          <button type="button" onClick={() => onCopy(record.username, "Username")}>
            Copy username
          </button>
        )}
      </div>
      <div>
        {/* The mask has a fixed length, so it does not reveal the real one. */}
        Password: <code>{isVisible ? record.password : "••••••••"}</code>{" "}
        <button type="button" onClick={() => setIsVisible(!isVisible)}>
          {isVisible ? "Hide password" : "Show password"}
        </button>{" "}
        <button type="button" onClick={() => onCopy(record.password, "Password")}>
          Copy password
        </button>
      </div>
      {record.notes && <pre>{record.notes}</pre>}
      <button type="button" onClick={onEdit}>
        Edit
      </button>{" "}
      <button type="button" onClick={onDelete}>
        Delete
      </button>
    </li>
  );
}
