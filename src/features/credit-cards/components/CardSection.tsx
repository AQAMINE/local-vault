import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import { SectionHeader } from "../../../components/common/SectionHeader";
import { deleteRecord } from "../../../core/vault/vault-trash";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import { useIsPhone } from "../../../hooks/useIsPhone";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { SectionProps } from "../../section.types";
import { TagFilter } from "../../tags/components/TagFilter";
import { type ListFilter, usableFilter } from "../../tags/tags";
import { useEditing } from "../../useEditing";
import type { CardDetails } from "../card.types";
import { addCard, editCard, findCards } from "../services/card.service";
import { CardForm } from "./CardForm";
import { CardDialog } from "./CardDialog";
import { CardItem } from "./CardItem";
import styles from "./CardSection.module.css";

export function CardSection(props: SectionProps<CreditCardRecord>) {
  const { records, knownTags, onChange, onCopy, onNotify } = props;
  const t = useTexts();
  const isPhone = useIsPhone();
  /** The record whose window is open. Only a phone has it. */
  const [openId, setOpenId] = useState<string | null>(null);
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
    setOpenId(null);
    if (onChange(deleteRecord(id))) onNotify("success", t.cards.trashed);
  }

  const opened = isPhone && records.find(({ id }) => id === openId);
  const itemProps = (record: CreditCardRecord) => ({
    record,
    onCopy,
    onEdit: () => {
      setOpenId(null);
      setEditing(record.id);
    },
    onDelete: () => remove(record.id),
  });

  return (
    <section aria-label={t.cards.title} className={styles.section}>
      <SectionHeader
        title={t.cards.title}
        addLabel={t.cards.add}
        onAdd={() => setEditing("new")}
        isEmpty={records.length === 0}
      />

      {records.length === 0 ? (
        <EmptyState icon="credit-card" title={t.cards.emptyTitle} text={t.cards.emptyText}>
          {isPhone && (
            <Button variant="primary" icon="plus" onClick={() => setEditing("new")}>
              {t.cards.add}
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          <SearchField label={t.cards.search} value={query} onChange={setQuery} hasShortcut />
          <TagFilter records={records} value={filter} onChange={setFilter} />
          <ul className={styles.grid}>
            {found.map((record) => (
              <CardItem
                key={record.id}
                {...itemProps(record)}
                onOpen={isPhone ? () => setOpenId(record.id) : null}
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

      {opened && <CardDialog {...itemProps(opened)} onClose={() => setOpenId(null)} />}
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
