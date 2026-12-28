import { useState } from "react";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import { formatCardNumber, isExpired, lastFour, maskCardNumber } from "../services/card.service";

interface Props {
  record: CreditCardRecord;
  onCopy: (text: string, label: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function CardItem({ record, onCopy, onEdit, onDelete }: Props) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <li aria-label={`${record.holderName}, ending in ${lastFour(record.cardNumber)}`}>
      <strong>{record.holderName}</strong>
      <div>
        Card number:{" "}
        <code>
          {isVisible ? formatCardNumber(record.cardNumber) : maskCardNumber(record.cardNumber)}
        </code>{" "}
        <button type="button" onClick={() => setIsVisible(!isVisible)}>
          {isVisible ? "Hide card number" : "Show card number"}
        </button>{" "}
        <button type="button" onClick={() => onCopy(record.cardNumber, "Card number")}>
          Copy card number
        </button>
      </div>
      <div>
        Expires: {String(record.expiryMonth).padStart(2, "0")}/{record.expiryYear}
        {isExpired(record) && " (expired)"}
      </div>
      {record.notes && <pre>{record.notes}</pre>}
      <button type="button" onClick={onEdit}>
        Edit
      </button>{" "}
      <button type="button" onClick={onDelete}>
        Delete
      </button>
    </li>
  );
}
