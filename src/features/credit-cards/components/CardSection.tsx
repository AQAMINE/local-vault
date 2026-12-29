import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import { deleteRecord } from "../../../core/vault/vault-trash";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { SectionProps } from "../../section.types";
import { TagFilter } from "../../tags/components/TagFilter";
import { type ListFilter, usableFilter } from "../../tags/tags";
import { useEditing } from "../../useEditing";
import type { CardDetails } from "../card.types";
import { addCard, editCard, findCards } from "../services/card.service";
import { CardForm } from "./CardForm";
import { CardItem } from "./CardItem";
import styles from "./CardSection.module.css";

export function CardSection(props: SectionProps<CreditCardRecord>) {
  const { records, knownTags, onChange, onCopy, onNotify } = props;
  const t = useTexts();
  const [query, setQuery] = useState("");
  const [chosenFilter, setFilter] = useState<ListFilter>("all");
  const { edited, isEditing, setEditing } = useEditing(records, props.onEditingChange);

  const filter = usableFilter(chosenFilter, records);
  const found = findCards(records, query, filter);

  function submit(details: CardDetails) {
    if (!onChange(edited ? editCard(edited.id, details) : addCard(details))) return;
    setEditing(null);
    onNotify("success", edited ? t.cards.updated : t.cards.added);
  }

  function remove(id: string) {
    if (onChange(deleteRecord(id))) onNotify("success", t.cards.trashed);
  }

  return (
    <section aria-label={t.cards.title} className={styles.section}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t.cards.title}</h1>
        <Button variant="primary" icon="plus" onClick={() => setEditing("new")}>
          {t.cards.add}
        </Button>
      </header>

      {records.length === 0 ? (
        <EmptyState icon="credit-card" title={t.cards.emptyTitle} text={t.cards.emptyText} />
      ) : (
        <>
          <SearchField label={t.cards.search} value={query} onChange={setQuery} hasShortcut />
          <TagFilter records={records} value={filter} onChange={setFilter} />
          <ul className={styles.grid}>
            {found.map((record) => (
              <CardItem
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
              <Icon name="search" /> {t.cards.noMatch}
            </p>
          )}
        </>
      )}

      {isEditing && (
        <CardForm
          record={edited}
          knownTags={knownTags}
          onSubmit={submit}
          onCancel={() => setEditing(null)}
        />
      )}
    </section>
  );
}
