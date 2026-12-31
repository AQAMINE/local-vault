import { Button } from "../../../components/common/Button";
import { DetailRow, Details } from "../../../components/common/Details";
import formStyles from "../../../components/common/Form.module.css";
import { Modal } from "../../../components/common/Modal";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagList } from "../../tags/components/TagList";
import {
  cardBrand,
  formatCardNumber,
  formatExpiry,
  isExpired,
  lastFour,
  maskCardNumber,
} from "../services/card.service";
import type { CardItemProps } from "./CardItem";

/** Everything about one card, for a phone. */
export function CardDialog(props: CardItemProps & { onClose: () => void }) {
  const { record, onCopy, onEdit, onDelete, onClose } = props;
  const t = useTexts();
  const expiry = formatExpiry(record);
  return (
    <Modal
      title={t.cards.ending(
        cardBrand(record.cardNumber) ?? t.cards.otherBrand,
        lastFour(record.cardNumber),
      )}
      icon="credit-card"
      hasBackdropClose
      onClose={onClose}
    >
      <Details>
        <DetailRow
          label={t.cards.number}
          value={formatCardNumber(record.cardNumber)}
          isLtr
          secret={{
            show: t.cards.showNumber,
            hide: t.cards.hideNumber,
            mask: maskCardNumber(record.cardNumber),
          }}
          copy={{
            label: t.cards.copyNumber,
            onCopy: () => onCopy(record.cardNumber, t.cards.number),
          }}
        />
        <DetailRow label={t.cards.holder} value={record.holderName} />
        <DetailRow
          label={isExpired(record) ? `${t.cards.expiry} (${t.cards.expired})` : t.cards.expiry}
          value={expiry}
          isLtr
        />
        {record.securityCode !== "" && (
          <DetailRow
            label={t.cards.securityCode}
            value={record.securityCode}
            isLtr
            secret={{ show: t.cards.showCode, hide: t.cards.hideCode, mask: "•••" }}
            copy={{
              label: t.cards.copyCode,
              onCopy: () => onCopy(record.securityCode, t.cards.codeShort),
            }}
          />
        )}
        {record.notes && <DetailRow label={t.common.notes} value={record.notes} isText />}
        <TagList tags={record.tags} />
      </Details>
      <div className={formStyles.actions}>
        <Button icon="trash-2" variant="danger" onClick={onDelete}>
          {t.common.delete}
        </Button>
        <Button icon="pencil" variant="primary" onClick={onEdit}>
          {t.common.edit}
        </Button>
      </div>
    </Modal>
  );
}
