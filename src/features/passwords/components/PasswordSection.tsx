import { useEffect, useState } from "react";
import { Button } from "../../../components/common/Button";
import { Choice } from "../../../components/common/Choice";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import type { Notify } from "../../../components/common/Toast";
import { useConfirm } from "../../../components/common/useConfirm";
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
import styles from "./PasswordSection.module.css";

interface Props {
  records: readonly PasswordRecord[];
  /** Returns false if the vault refused the change. */
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onCopy: (text: string, label: string) => void;
  onNotify: Notify;
  /** Tells the application that a form with unsaved text is open. */
  onEditingChange: (isEditing: boolean) => void;
}

export function PasswordSection({ records, onChange, onCopy, onNotify, onEditingChange }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites">("all");
  /** The id being edited, "new" for a new password, or null. */
  const [editing, setEditing] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const isEditing = editing !== null;
  useEffect(() => {
    onEditingChange(isEditing);
    return () => onEditingChange(false);
  }, [isEditing, onEditingChange]);

  const edited = records.find(({ id }) => id === editing) ?? null;
  const found = findPasswords(records, query, filter === "favorites");

  function submit(input: PasswordInput) {
    if (!onChange(edited ? editPassword(edited.id, input) : addPassword(input))) return;
    setEditing(null);
    const done = edited ? "Password updated" : "Password added";
    onNotify("success", `${done}. Save the vault to keep it.`);
  }

  async function remove(record: PasswordRecord) {
    const isConfirmed = await confirm({
      title: "Delete this password?",
      text: `“${record.title}” will be removed from the vault.`,
      action: "Delete password",
    });
    if (isConfirmed && onChange(deletePassword(record.id))) {
      onNotify("success", "Password deleted. Save the vault to make it final.");
    }
  }

  return (
    <section aria-label="Passwords" className={styles.section}>
      <header className={styles.header}>
        <h1 className={styles.title}>Passwords</h1>
        <Button variant="primary" icon="plus" onClick={() => setEditing("new")}>
          Add password
        </Button>
      </header>

      {records.length === 0 ? (
        <EmptyState
          icon="key-round"
          title="No passwords yet"
          text="Add your first password. It stays hidden until you choose to show or copy it."
        />
      ) : (
        <>
          <SearchField label="Search passwords" value={query} onChange={setQuery} />
          <Choice
            label="Show"
            options={[
              { value: "all", label: "All" },
              { value: "favorites", label: "Favorites", icon: "star" },
            ]}
            value={filter}
            onChange={setFilter}
          />
          {found.length > 0 ? (
            <ul className={styles.list}>
              {found.map((record) => (
                <PasswordItem
                  key={record.id}
                  record={record}
                  onCopy={onCopy}
                  onToggleFavorite={() => onChange(toggleFavorite(record.id))}
                  onEdit={() => setEditing(record.id)}
                  onDelete={() => void remove(record)}
                />
              ))}
            </ul>
          ) : (
            <p className={styles.nothing}>
              <Icon name="search" /> No password matches.
            </p>
          )}
        </>
      )}

      {isEditing && (
        <PasswordForm record={edited} onSubmit={submit} onCancel={() => setEditing(null)} />
      )}
      {confirmDialog}
    </section>
  );
}
