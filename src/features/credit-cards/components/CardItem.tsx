import { useState } from "react";
import { IconButton } from "../../../components/common/Button";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import {
  cardArt,
  cardBrand,
  formatCardNumber,
  formatExpiry,
  isExpired,
  lastFour,
  maskCardNumber,
} from "../services/card.service";
import { BankCard } from "./BankCard";
import { CARD_ART_COUNT } from "./CardArt";
import styles from "./CardSection.module.css";

interface Props {
  record: CreditCardRecord;
  onCopy: (text: string, label: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function CardItem({ record, onCopy, onEdit, onDelete }: Props) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <li
      className={styles.item}
      aria-label={`${record.holderName}, ending in ${lastFour(record.cardNumber)}`}
    >
      <BankCard
        number={isVisible ? formatCardNumber(record.cardNumber) : maskCardNumber(record.cardNumber)}
        holderName={record.holderName}
        expiry={formatExpiry(record)}
        brand={cardBrand(record.cardNumber)}
        art={cardArt(record.id, CARD_ART_COUNT)}
        isExpired={isExpired(record)}
      />
      <div className={styles.actions}>
        <IconButton
          icon={isVisible ? "eye-off" : "eye"}
          label={isVisible ? "Hide card number" : "Show card number"}
          onClick={() => setIsVisible(!isVisible)}
        />
        <IconButton
          icon="copy"
          label="Copy card number"
          onClick={() => onCopy(record.cardNumber, "Card number")}
        />
        <span className={styles.spacer} />
        <IconButton icon="pencil" label="Edit" onClick={onEdit} />
        <IconButton icon="trash-2" label="Delete" tone="danger" onClick={onDelete} />
      </div>
      {record.notes && <p className={styles.notes}>{record.notes}</p>}
    </li>
  );
}
