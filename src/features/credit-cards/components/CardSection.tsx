import { useEffect, useState } from "react";
import { Button } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import { SearchField } from "../../../components/common/SearchField";
import type { Notify } from "../../../components/common/Toast";
import { useConfirm } from "../../../components/common/useConfirm";
import type { CreditCardRecord, VaultPayload } from "../../../core/vault/vault.types";
import type { CardDetails } from "../card.types";
import { addCard, deleteCard, editCard, findCards, lastFour } from "../services/card.service";
import { CardForm } from "./CardForm";
import { CardItem } from "./CardItem";
import styles from "./CardSection.module.css";

interface Props {
  records: readonly CreditCardRecord[];
  /** Returns false if the vault refused the change. */
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onCopy: (text: string, label: string) => void;
  onNotify: Notify;
  /** Tells the application that a form with unsaved text is open. */
  onEditingChange: (isEditing: boolean) => void;
}

export function CardSection({ records, onChange, onCopy, onNotify, onEditingChange }: Props) {
  const [query, setQuery] = useState("");
  /** The id being edited, "new" for a new card, or null. */
  const [editing, setEditing] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const isEditing = editing !== null;
  useEffect(() => {
    onEditingChange(isEditing);
    return () => onEditingChange(false);
  }, [isEditing, onEditingChange]);

  const edited = records.find(({ id }) => id === editing) ?? null;
  const found = findCards(records, query);

  function submit(details: CardDetails) {
    if (!onChange(edited ? editCard(edited.id, details) : addCard(details))) return;
    setEditing(null);
    onNotify("success", `${edited ? "Card updated" : "Card added"}. Save the vault to keep it.`);
  }

  async function remove(record: CreditCardRecord) {
    const isConfirmed = await confirm({
      title: "Delete this card?",
      text: `The card of ${record.holderName} ending in ${lastFour(record.cardNumber)} will be removed from the vault.`,
      action: "Delete card",
    });
    if (isConfirmed && onChange(deleteCard(record.id))) {
      onNotify("success", "Card deleted. Save the vault to make it final.");
    }
  }

  return (
    <section aria-label="Credit cards" className={styles.section}>
      <header className={styles.header}>
        <h1 className={styles.title}>Credit cards</h1>
        <Button variant="primary" icon="plus" onClick={() => setEditing("new")}>
          Add card
        </Button>
      </header>

      {records.length === 0 ? (
        <EmptyState
          icon="credit-card"
          title="No cards yet"
          text="Add your first card. Its number stays masked until you choose to show it."
        />
      ) : (
        <>
          <SearchField label="Search cards" value={query} onChange={setQuery} />
          <ul className={styles.grid}>
            {found.map((record) => (
              <CardItem
                key={record.id}
                record={record}
                onCopy={onCopy}
                onEdit={() => setEditing(record.id)}
                onDelete={() => void remove(record)}
              />
            ))}
          </ul>
          {found.length === 0 && (
            <p className={styles.nothing}>
              <Icon name="search" /> No card matches “{query}”.
            </p>
          )}
        </>
      )}

      {isEditing && (
        <CardForm record={edited} onSubmit={submit} onCancel={() => setEditing(null)} />
      )}
      {confirmDialog}
    </section>
  );
}
