import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { Choice } from "../../../components/common/Choice";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import { deleteRecord } from "../../../core/vault/vault-trash";
import { ImportDialog } from "../../import/components/ImportDialog";
import { findPasswords, restoreOldPassword, toggleFavorite } from "../services/password.service";
import { PasswordItem } from "./PasswordItem";
import styles from "./PasswordSection.module.css";
import { type PasswordEditorProps, usePasswordEditor } from "./usePasswordEditor";

interface Props extends PasswordEditorProps {
  onCopy: (text: string, label: string) => void;
}

export function PasswordSection(props: Props) {
  const { records, onChange, onCopy, onNotify } = props;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites">("all");
  const [isImporting, setIsImporting] = useState(false);
  const [edit, form] = usePasswordEditor(props);

  const found = findPasswords(records, query, filter === "favorites");

  function remove(id: string) {
    if (onChange(deleteRecord(id))) onNotify("success", "Password moved to the trash.");
  }

  return (
    <section aria-label="Passwords" className={styles.section}>
      <header className={styles.header}>
        <h1 className={styles.title}>Passwords</h1>
        <div className={styles.buttons}>
          <Button icon="file-up" onClick={() => setIsImporting(true)}>
            Import
          </Button>
          <Button variant="primary" icon="plus" onClick={() => edit("new")}>
            Add password
          </Button>
        </div>
      </header>

      {records.length === 0 ? (
        <EmptyState
          icon="key-round"
          title="No passwords yet"
          text="Add your first password, or import the ones that your browser has. They stay hidden until you choose to show or copy them."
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
                  onEdit={() => edit(record.id)}
                  onDelete={() => remove(record.id)}
                  onRestore={(old) => {
                    if (onChange(restoreOldPassword(record.id, old))) {
                      onNotify("success", "The old password is in use again. Save to keep it.");
                    }
                  }}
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

      {form}
      {isImporting && (
        <ImportDialog
          records={records}
          onChange={onChange}
          onClose={() => setIsImporting(false)}
        />
      )}
    </section>
  );
}
