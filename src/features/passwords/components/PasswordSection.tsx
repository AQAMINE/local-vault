import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import { SectionHeader } from "../../../components/common/SectionHeader";
import { deleteRecord } from "../../../core/vault/vault-trash";
import type { OldPassword, PasswordRecord } from "../../../core/vault/vault.types";
import { useIsPhone } from "../../../hooks/useIsPhone";
import { useTexts } from "../../../i18n/LanguageProvider";
import { ImportDialog } from "../../import/components/ImportDialog";
import type { SectionProps } from "../../section.types";
import { TagFilter } from "../../tags/components/TagFilter";
import { type ListFilter, usableFilter } from "../../tags/tags";
import { findPasswords, restoreOldPassword, toggleFavorite } from "../services/password.service";
import { PasswordDialog } from "./PasswordDialog";
import { PasswordItem } from "./PasswordItem";
import { PasswordRow } from "./PasswordRow";
import styles from "./PasswordSection.module.css";
import { usePasswordEditor } from "./usePasswordEditor";

export function PasswordSection(props: SectionProps<PasswordRecord>) {
  const { records, onChange, onCopy, onNotify } = props;
  const t = useTexts();
  const isPhone = useIsPhone();
  /** The record whose window is open. Only a phone has it. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [chosenFilter, setFilter] = useState<ListFilter>("all");
  const [isImporting, setIsImporting] = useState(false);
  const [edit, form] = usePasswordEditor(props);

  const filter = usableFilter(chosenFilter, records);
  const found = findPasswords(records, query, filter);

  function remove(id: string) {
    setOpenId(null);
    if (onChange(deleteRecord(id))) onNotify("success", t.passwords.trashed);
  }

  const opened = isPhone && records.find(({ id }) => id === openId);
  const itemProps = (record: PasswordRecord) => ({
    record,
    onCopy,
    onToggleFavorite: () => onChange(toggleFavorite(record.id)),
    onEdit: () => {
      setOpenId(null);
      edit(record.id);
    },
    onDelete: () => remove(record.id),
    onRestore: (old: OldPassword) => {
      if (onChange(restoreOldPassword(record.id, old))) {
        onNotify("success", t.passwords.usedAgain);
      }
    },
  });

  return (
    <section aria-label={t.passwords.title} className={styles.section}>
      <SectionHeader
        title={t.passwords.title}
        addLabel={t.passwords.add}
        onAdd={() => edit("new")}
        isEmpty={records.length === 0}
      >
        <Button icon="file-up" onClick={() => setIsImporting(true)}>
          {t.passwords.import}
        </Button>
      </SectionHeader>

      {records.length === 0 ? (
        <EmptyState icon="key-round" title={t.passwords.emptyTitle} text={t.passwords.emptyText}>
          {isPhone && (
            <Button variant="primary" icon="plus" onClick={() => edit("new")}>
              {t.passwords.add}
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          <SearchField label={t.passwords.search} value={query} onChange={setQuery} hasShortcut />
          <TagFilter records={records} value={filter} onChange={setFilter} hasFavorites />
          {found.length > 0 ? (
            <ul className={styles.list}>
              {found.map((record) =>
                isPhone ? (
                  <PasswordRow
                    key={record.id}
                    record={record}
                    onOpen={() => setOpenId(record.id)}
                    onCopy={onCopy}
                  />
                ) : (
                  <PasswordItem key={record.id} {...itemProps(record)} />
                ),
              )}
            </ul>
          ) : (
            <p className={styles.nothing}>
              <Icon name="search" /> {t.passwords.noMatch}
            </p>
          )}
        </>
      )}

      {opened && <PasswordDialog {...itemProps(opened)} onClose={() => setOpenId(null)} />}
      {form}
      {isImporting && (
        <ImportDialog records={records} onChange={onChange} onClose={() => setIsImporting(false)} />
      )}
    </section>
  );
}
