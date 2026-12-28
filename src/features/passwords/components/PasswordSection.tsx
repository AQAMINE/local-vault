import { useEffect, useState } from "react";
import type { PasswordRecord, VaultPayload } from "../../../core/vault/vault.types";
import type { PasswordInput } from "../password.types";
import {
  addPassword,
  deletePassword,
  editPassword,
  findPasswords,
  toggleFavorite,
} from "../services/password.service";
import { PasswordForm } from "./PasswordForm";
import { PasswordItem } from "./PasswordItem";

interface Props {
  records: readonly PasswordRecord[];
  /** Returns false if the vault refused the change. */
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onCopy: (text: string, label: string) => void;
  /** Tells the application that a form with unsaved text is open. */
  onEditingChange: (isEditing: boolean) => void;
}

export function PasswordSection({ records, onChange, onCopy, onEditingChange }: Props) {
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  /** The id being edited, "new" for a new password, or null. */
  const [editing, setEditing] = useState<string | null>(null);

  const isEditing = editing !== null;
  useEffect(() => {
    onEditingChange(isEditing);
    return () => onEditingChange(false);
  }, [isEditing, onEditingChange]);

  if (editing !== null) {
    const record = records.find(({ id }) => id === editing) ?? null;
    const submit = (input: PasswordInput) => {
      const change = record ? editPassword(record.id, input) : addPassword(input);
      if (onChange(change)) setEditing(null);
    };
    return (
      <section aria-label="Passwords">
        <h2>Passwords</h2>
        <PasswordForm record={record} onSubmit={submit} onCancel={() => setEditing(null)} />
      </section>
    );
  }

  const found = findPasswords(records, query, favoritesOnly);
  return (
    <section aria-label="Passwords">
      <h2>Passwords ({records.length})</h2>
      <button type="button" onClick={() => setEditing("new")}>
        Add password
      </button>{" "}
      <label>
        Search passwords{" "}
        <input
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>{" "}
      <label>
        <input
          type="checkbox"
          checked={favoritesOnly}
          onChange={(event) => setFavoritesOnly(event.target.checked)}
        />{" "}
        Favorites only
      </label>
      {found.length === 0 && (
        <p>{records.length === 0 ? "No passwords yet." : "No password matches."}</p>
      )}
      <ul>
        {found.map((record) => (
          <PasswordItem
            key={record.id}
            record={record}
            onCopy={onCopy}
            onToggleFavorite={() => onChange(toggleFavorite(record.id))}
            onEdit={() => setEditing(record.id)}
            onDelete={() => {
              if (window.confirm(`Delete "${record.title}"?`)) onChange(deletePassword(record.id));
            }}
          />
        ))}
      </ul>
    </section>
  );
}
