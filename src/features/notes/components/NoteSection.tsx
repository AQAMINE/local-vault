import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import { deleteRecord } from "../../../core/vault/vault-trash";
import type { SecureNoteRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { SectionProps } from "../../section.types";
import { TagFilter } from "../../tags/components/TagFilter";
import { type ListFilter, usableFilter } from "../../tags/tags";
import { useEditing } from "../../useEditing";
import type { NoteInput } from "../note.types";
import { addNote, editNote, findNotes } from "../services/note.service";
import { NoteForm } from "./NoteForm";
import { NoteItem } from "./NoteItem";
import styles from "./NoteSection.module.css";

export function NoteSection(props: SectionProps<SecureNoteRecord>) {
  const { records, knownTags, onChange, onCopy, onNotify } = props;
  const t = useTexts();
  const [query, setQuery] = useState("");
  const [chosenFilter, setFilter] = useState<ListFilter>("all");
  const { edited, isEditing, setEditing } = useEditing(records, props.onEditingChange);

  const filter = usableFilter(chosenFilter, records);
  const found = findNotes(records, query, filter);

  function submit(input: NoteInput) {
    if (!onChange(edited ? editNote(edited.id, input) : addNote(input))) return;
    setEditing(null);
    onNotify("success", edited ? t.notes.updated : t.notes.added);
  }

  function remove(id: string) {
    if (onChange(deleteRecord(id))) onNotify("success", t.notes.trashed);
  }

  return (
    <section aria-label={t.notes.title} className={styles.section}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t.notes.title}</h1>
        <Button variant="primary" icon="plus" onClick={() => setEditing("new")}>
          {t.notes.add}
        </Button>
      </header>

      {records.length === 0 ? (
        <EmptyState icon="notebook-text" title={t.notes.emptyTitle} text={t.notes.emptyText} />
      ) : (
        <>
          <SearchField label={t.notes.search} value={query} onChange={setQuery} hasShortcut />
          <TagFilter records={records} value={filter} onChange={setFilter} />
          <ul className={styles.grid}>
            {found.map((record) => (
              <NoteItem
                key={record.id}
                record={record}
                onCopy={onCopy}
                onEdit={() => setEditing(record.id)}
                onDelete={() => remove(record.id)}
              />
            ))}
          </ul>
          {found.length === 0 && (
            <p className={styles.nothing}>
              <Icon name="search" /> {t.notes.noMatch} {t.notes.searchHint}
            </p>
          )}
        </>
      )}

      {isEditing && (
        <NoteForm
          record={edited}
          knownTags={knownTags}
          onSubmit={submit}
          onCancel={() => setEditing(null)}
        />
      )}
    </section>
  );
}
