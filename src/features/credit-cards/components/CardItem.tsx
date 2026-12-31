import { useState } from "react";
import { IconButton } from "../../../components/common/Button";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagList } from "../../tags/components/TagList";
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
  const t = useTexts();
  const [isVisible, setIsVisible] = useState(false);
  const [isCodeVisible, setIsCodeVisible] = useState(false);

  return (
    <li
      className={styles.item}
      aria-label={t.cards.named(record.holderName, lastFour(record.cardNumber))}
    >
      <BankCard
        number={isVisible ? formatCardNumber(record.cardNumber) : maskCardNumber(record.cardNumber)}
        holderName={record.holderName}
        expiry={formatExpiry(record)}
        brand={cardBrand(record.cardNumber) ?? t.cards.otherBrand}
        art={cardArt(record.id, CARD_ART_COUNT)}
        color={record.color}
        isExpired={isExpired(record)}
      />
      <div className={styles.actions}>
        <IconButton
          icon={isVisible ? "eye-off" : "eye"}
          label={isVisible ? t.cards.hideNumber : t.cards.showNumber}
          onClick={() => setIsVisible(!isVisible)}
        />
        <IconButton
          icon="copy"
          label={t.cards.copyNumber}
          onClick={() => onCopy(record.cardNumber, t.cards.number)}
        />
        <span className={styles.spacer} />
        <IconButton icon="pencil" label={t.common.edit} onClick={onEdit} />
        <IconButton icon="trash-2" label={t.common.delete} tone="danger" onClick={onDelete} />
      </div>
      {record.securityCode !== "" && (
        <div className={styles.code}>
          <span>{t.cards.codeShort}</span>
          <code dir="ltr">{isCodeVisible ? record.securityCode : "•••"}</code>
          <IconButton
            icon={isCodeVisible ? "eye-off" : "eye"}
            label={isCodeVisible ? t.cards.hideCode : t.cards.showCode}
            onClick={() => setIsCodeVisible(!isCodeVisible)}
          />
          <IconButton
            icon="copy"
            label={t.cards.copyCode}
            onClick={() => onCopy(record.securityCode, t.cards.codeShort)}
          />
        </div>
      )}
      <TagList tags={record.tags} />
      {record.notes && <p className={styles.notes}>{record.notes}</p>}
    </li>
  );
}
