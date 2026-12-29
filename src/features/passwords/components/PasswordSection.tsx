import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import { deleteRecord } from "../../../core/vault/vault-trash";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { ImportDialog } from "../../import/components/ImportDialog";
import type { SectionProps } from "../../section.types";
import { TagFilter } from "../../tags/components/TagFilter";
import { type ListFilter, usableFilter } from "../../tags/tags";
import { findPasswords, restoreOldPassword, toggleFavorite } from "../services/password.service";
import { PasswordItem } from "./PasswordItem";
import styles from "./PasswordSection.module.css";
import { usePasswordEditor } from "./usePasswordEditor";

export function PasswordSection(props: SectionProps<PasswordRecord>) {
  const { records, onChange, onCopy, onNotify } = props;
  const t = useTexts();
  const [query, setQuery] = useState("");
  const [chosenFilter, setFilter] = useState<ListFilter>("all");
  const [isImporting, setIsImporting] = useState(false);
  const [edit, form] = usePasswordEditor(props);

  const filter = usableFilter(chosenFilter, records);
  const found = findPasswords(records, query, filter);

  function remove(id: string) {
    if (onChange(deleteRecord(id))) onNotify("success", t.passwords.trashed);
  }

  return (
    <section aria-label={t.passwords.title} className={styles.section}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t.passwords.title}</h1>
        <div className={styles.buttons}>
          <Button icon="file-up" onClick={() => setIsImporting(true)}>
            {t.passwords.import}
          </Button>
          <Button variant="primary" icon="plus" onClick={() => edit("new")}>
            {t.passwords.add}
          </Button>
        </div>
      </header>

      {records.length === 0 ? (
        <EmptyState
          icon="key-round"
          title={t.passwords.emptyTitle}
          text={t.passwords.emptyText}
        />
      ) : (
        <>
          <SearchField label={t.passwords.search} value={query} onChange={setQuery} hasShortcut />
          <TagFilter records={records} value={filter} onChange={setFilter} hasFavorites />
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
                      onNotify("success", t.passwords.usedAgain);
                    }
                  }}
                />
              ))}
            </ul>
          ) : (
            <p className={styles.nothing}>
              <Icon name="search" /> {t.passwords.noMatch}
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
