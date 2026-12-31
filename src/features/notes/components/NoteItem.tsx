import { type CSSProperties, useState } from "react";
import { IconButton } from "../../../components/common/Button";
import { CoverButton } from "../../../components/common/CoverButton";
import { classes } from "../../../components/common/classes";
import { Icon } from "../../../components/common/Icon";
import type { SecureNoteRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagList } from "../../tags/components/TagList";
import styles from "./NoteSection.module.css";

export interface NoteItemProps {
  record: SecureNoteRecord;
  onCopy: (text: string, label: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

interface Opener {
  /** On a phone, a tap opens a window that has the buttons. */
  onOpen: (() => void) | null;
}

export function NoteItem({ record, onCopy, onEdit, onDelete, onOpen }: NoteItemProps & Opener) {
  const t = useTexts();
  const [isVisible, setIsVisible] = useState(false);
  return (
    <li
      className={classes(styles.item, record.color !== "" && styles.colored)}
      style={record.color === "" ? undefined : ({ "--note-color": record.color } as CSSProperties)}
      aria-label={record.title}
    >
      <div className={styles.top}>
        <span className={styles.badge}>
          <Icon name="notebook-text" size={20} />
        </span>
        <h2 className={styles.name}>
          <bdi>{record.title}</bdi>
        </h2>
      </div>
      {onOpen ? (
        <CoverButton label={t.common.open(record.title)} onClick={onOpen} />
      ) : (
        <>
          {/* The mask has a fixed length, so it does not reveal the real one. */}
          <p className={styles.content}>{isVisible ? record.content : "••••••••"}</p>
          <TagList tags={record.tags} />
          <div className={styles.actions}>
            <IconButton
              icon={isVisible ? "eye-off" : "eye"}
              label={isVisible ? t.notes.hideContent : t.notes.showContent}
              onClick={() => setIsVisible(!isVisible)}
            />
            <IconButton
              icon="copy"
              label={t.notes.copyContent}
              onClick={() => onCopy(record.content, t.notes.copied)}
            />
            <span className={styles.spacer} />
            <IconButton icon="pencil" label={t.common.edit} onClick={onEdit} />
            <IconButton icon="trash-2" label={t.common.delete} tone="danger" onClick={onDelete} />
          </div>
        </>
      )}
    </li>
  );
}
