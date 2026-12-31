import { type Dispatch, memo, type SetStateAction, useState } from "react";
import { IconButton } from "../../../components/common/Button";
import { classes } from "../../../components/common/classes";
import { useTexts } from "../../../i18n/LanguageProvider";
import { type Answer, type ImportRow, toggleRow } from "../password-import";
import { AnswerButtons } from "./AnswerButtons";
import styles from "./ImportList.module.css";
import { VersionCompare } from "./VersionCompare";

/** The row that shows its comparison. A pinned one stays open when the mouse leaves. */
export interface OpenRow {
  id: number;
  isPinned: boolean;
}

interface Props {
  row: ImportRow;
  isSelected: boolean;
  isOpen: boolean;
  isPinned: boolean;
  answer: Answer | undefined;
  onSelect: Dispatch<SetStateAction<readonly ImportRow[]>>;
  onAnswer: (rows: readonly ImportRow[], answer: Answer) => void;
  onOpen: Dispatch<SetStateAction<OpenRow | null>>;
}

/** Drawn again only when it changes, because a file can have thousands of rows. */
export const ImportListRow = memo(function ImportListRow(props: Props) {
  const { row, isSelected, isOpen, isPinned, answer, onSelect, onAnswer, onOpen } = props;
  const t = useTexts();
  const [isVisible, setIsVisible] = useState(false);
  const { id, input, status } = row;
  const isDuplicate = row.others.length > 0;

  return (
    <li
      className={styles.row}
      onPointerEnter={({ pointerType }) => {
        if (pointerType === "mouse") onOpen(isDuplicate ? { id, isPinned: false } : null);
      }}
      onPointerLeave={({ pointerType }) => {
        if (pointerType === "mouse") onOpen((open) => (open?.isPinned ? open : null));
      }}
    >
      <label className={styles.label}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onSelect((selected) => toggleRow(selected, row))}
        />
        <span className={styles.names}>
          <bdi className={styles.title}>{input.title}</bdi>
          <span className={styles.details}>
            {input.username && <bdi dir="ltr">{input.username}</bdi>}
            {input.url && <bdi dir="ltr">{new URL(input.url).host}</bdi>}
          </span>
        </span>
      </label>
      {isDuplicate && (
        // For a touch screen and the keyboard. With a mouse, resting on the row is enough.
        <button
          type="button"
          className={classes(styles.mark, status === "same" && styles.same)}
          aria-expanded={isOpen}
          title={t.import.compare}
          onClick={() => onOpen(isPinned ? null : { id, isPinned: true })}
        >
          {status === "same" ? t.import.identical : t.import.duplicate}
        </button>
      )}
      <div className={styles.secret}>
        {/* The mask has a fixed length, so it does not reveal the real one. */}
        <code className={styles.password}>
          <bdi dir="ltr">{isVisible ? input.password : "••••••••"}</bdi>
        </code>
        <IconButton
          icon={isVisible ? "eye-off" : "eye"}
          label={isVisible ? t.passwords.hidePassword : t.passwords.showPassword}
          onClick={() => setIsVisible(!isVisible)}
        />
      </div>
      {row.replaces !== null && (
        <div className={styles.answers}>
          <AnswerButtons
            label={t.import.askText[status === "same" ? "same" : "different"]}
            value={isSelected ? answer : "skip"}
            onAnswer={(given) => onAnswer([row], given)}
          />
        </div>
      )}
      {isOpen && <VersionCompare row={row} isVisible={isVisible} isPinned={isPinned} />}
    </li>
  );
});
