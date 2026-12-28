import { useEffect, useState } from "react";
import type { CreditCardRecord, VaultPayload } from "../../../core/vault/vault.types";
import type { CardDetails } from "../card.types";
import { addCard, deleteCard, editCard, findCards, lastFour } from "../services/card.service";
import { CardForm } from "./CardForm";
import { CardItem } from "./CardItem";

interface Props {
  records: readonly CreditCardRecord[];
  /** Returns false if the vault refused the change. */
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onCopy: (text: string, label: string) => void;
  /** Tells the application that a form with unsaved text is open. */
  onEditingChange: (isEditing: boolean) => void;
}

export function CardSection({ records, onChange, onCopy, onEditingChange }: Props) {
  const [query, setQuery] = useState("");
  /** The id being edited, "new" for a new card, or null. */
  const [editing, setEditing] = useState<string | null>(null);

  const isEditing = editing !== null;
  useEffect(() => {
    onEditingChange(isEditing);
    return () => onEditingChange(false);
  }, [isEditing, onEditingChange]);

  if (editing !== null) {
    const record = records.find(({ id }) => id === editing) ?? null;
    const submit = (details: CardDetails) => {
      const change = record ? editCard(record.id, details) : addCard(details);
      if (onChange(change)) setEditing(null);
    };
    return (
      <section aria-label="Credit cards">
        <h2>Credit cards</h2>
        <CardForm record={record} onSubmit={submit} onCancel={() => setEditing(null)} />
      </section>
    );
  }

  const found = findCards(records, query);
  return (
    <section aria-label="Credit cards">
      <h2>Credit cards ({records.length})</h2>
      <button type="button" onClick={() => setEditing("new")}>
        Add card
      </button>{" "}
      <label>
        Search cards{" "}
        <input
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {found.length === 0 && <p>{records.length === 0 ? "No cards yet." : "No card matches."}</p>}
      <ul>
        {found.map((record) => (
          <CardItem
            key={record.id}
            record={record}
            onCopy={onCopy}
            onEdit={() => setEditing(record.id)}
            onDelete={() => {
              const name = `${record.holderName}, ending in ${lastFour(record.cardNumber)}`;
              if (window.confirm(`Delete the card of ${name}?`)) onChange(deleteCard(record.id));
            }}
          />
        ))}
      </ul>
    </section>
  );
}
