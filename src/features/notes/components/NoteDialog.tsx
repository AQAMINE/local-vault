import { Button } from "../../../components/common/Button";
import { DetailRow, Details } from "../../../components/common/Details";
import formStyles from "../../../components/common/Form.module.css";
import { Modal } from "../../../components/common/Modal";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagList } from "../../tags/components/TagList";
import type { NoteItemProps } from "./NoteItem";

/** Everything about one note, for a phone. */
export function NoteDialog(props: NoteItemProps & { onClose: () => void }) {
  const { record, onCopy, onEdit, onDelete, onClose } = props;
  const t = useTexts();
  return (
    <Modal title={record.title} icon="notebook-text" hasBackdropClose onClose={onClose}>
      <Details>
        <DetailRow
          label={t.notes.content}
          value={record.content}
          isText
          secret={{ show: t.notes.showContent, hide: t.notes.hideContent }}
          copy={{
            label: t.notes.copyContent,
            onCopy: () => onCopy(record.content, t.notes.copied),
          }}
        />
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
