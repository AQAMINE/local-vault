import { Button, IconButton } from "../../../components/common/Button";
import { DetailRow, Details } from "../../../components/common/Details";
import formStyles from "../../../components/common/Form.module.css";
import { Modal } from "../../../components/common/Modal";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagList } from "../../tags/components/TagList";
import { normalizeUrl } from "../password.validation";
import { PasswordHistory } from "./PasswordHistory";
import { PasswordIcon } from "./PasswordIcon";
import type { PasswordItemProps } from "./PasswordItem";

/** Everything about one password, for a phone. */
export function PasswordDialog(props: PasswordItemProps & { onClose: () => void }) {
  const { record, onCopy, onToggleFavorite, onEdit, onDelete, onRestore, onClose } = props;
  const t = useTexts();
  // Checked again here, because the address may come from an imported file.
  const link = record.url && normalizeUrl(record.url);

  return (
    <Modal
      title={record.title}
      badge={<PasswordIcon icon={record.icon} title={record.title} />}
      hasBackdropClose
      onClose={onClose}
    >
      <Details>
        {record.username && (
          <DetailRow
            label={t.passwords.username}
            value={record.username}
            isLtr
            copy={{
              label: t.passwords.copyUsername,
              onCopy: () => onCopy(record.username, t.passwords.username),
            }}
          />
        )}
        <DetailRow
          label={t.passwords.password}
          value={record.password}
          isLtr
          secret={{ show: t.passwords.showPassword, hide: t.passwords.hidePassword }}
          copy={{
            label: t.passwords.copyPassword,
            onCopy: () => onCopy(record.password, t.passwords.password),
          }}
        />
        {record.url && (
          <DetailRow
            label={t.passwords.website}
            value={link ? new URL(link).host : record.url}
            link={link || null}
            isLtr
          />
        )}
        {record.notes && <DetailRow label={t.common.notes} value={record.notes} isText />}
        <TagList tags={record.tags} />
        {record.history.length > 0 && (
          <PasswordHistory history={record.history} onCopy={onCopy} onRestore={onRestore} />
        )}
      </Details>
      <div className={formStyles.actions}>
        <IconButton
          icon="star"
          label={t.passwords.favorite}
          isFilled={record.favorite}
          aria-pressed={record.favorite}
          onClick={onToggleFavorite}
        />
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
