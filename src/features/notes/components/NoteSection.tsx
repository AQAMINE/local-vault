import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import { SectionHeader } from "../../../components/common/SectionHeader";
import { deleteRecord } from "../../../core/vault/vault-trash";
import type { SecureNoteRecord } from "../../../core/vault/vault.types";
import { useIsPhone } from "../../../hooks/useIsPhone";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { SectionProps } from "../../section.types";
import { TagFilter } from "../../tags/components/TagFilter";
import { type ListFilter, usableFilter } from "../../tags/tags";
import { useEditing } from "../../useEditing";
import type { NoteInput } from "../note.types";
import { addNote, editNote, findNotes } from "../services/note.service";
import { NoteForm } from "./NoteForm";
import { NoteDialog } from "./NoteDialog";
import { NoteItem } from "./NoteItem";
import styles from "./NoteSection.module.css";

export function NoteSection(props: SectionProps<SecureNoteRecord>) {
  const { records, knownTags, onChange, onCopy, onNotify } = props;
  const t = useTexts();
  const isPhone = useIsPhone();
  /** The record whose window is open. Only a phone has it. */
  const [openId, setOpenId] = useState<string | null>(null);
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
    setOpenId(null);
    if (onChange(deleteRecord(id))) onNotify("success", t.notes.trashed);
  }

  const opened = isPhone && records.find(({ id }) => id === openId);
  const itemProps = (record: SecureNoteRecord) => ({
    record,
    onCopy,
    onEdit: () => {
      setOpenId(null);
      setEditing(record.id);
    },
    onDelete: () => remove(record.id),
  });

  return (
    <section aria-label={t.notes.title} className={styles.section}>
      <SectionHeader
        title={t.notes.title}
        addLabel={t.notes.add}
        onAdd={() => setEditing("new")}
        isEmpty={records.length === 0}
      />

      {records.length === 0 ? (
        <EmptyState icon="notebook-text" title={t.notes.emptyTitle} text={t.notes.emptyText}>
          {isPhone && (
            <Button variant="primary" icon="plus" onClick={() => setEditing("new")}>
              {t.notes.add}
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          <SearchField label={t.notes.search} value={query} onChange={setQuery} hasShortcut />
          <TagFilter records={records} value={filter} onChange={setFilter} />
          <ul className={styles.grid}>
            {found.map((record) => (
              <NoteItem
                key={record.id}
                {...itemProps(record)}
                onOpen={isPhone ? () => setOpenId(record.id) : null}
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

      {opened && <NoteDialog {...itemProps(opened)} onClose={() => setOpenId(null)} />}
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
