import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { Modal } from "../../../components/common/Modal";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { Answer, ImportRow } from "../password-import";
import { ANSWERS } from "./AnswerButtons";
import styles from "./DuplicateQuestion.module.css";
import { Versions } from "./VersionCompare";

interface Props {
  /** The duplicates that have no answer yet. The question is about the first one. */
  waiting: readonly ImportRow[];
  total: number;
  onAnswer: (rows: readonly ImportRow[], answer: Answer) => void;
  onBack: () => void;
}

/** Asks what to do with a duplicate, as a computer does when a file already exists. */
export function DuplicateQuestion({ waiting, total, onAnswer, onBack }: Props) {
  const t = useTexts();
  const [isVisible, setIsVisible] = useState(false);
  const [isForAll, setIsForAll] = useState(false);
  const [row, ...others] = waiting;
  if (!row) return null;

  return (
    <Modal
      title={t.import.askTitle}
      icon="triangle-alert"
      description={`${t.import.askProgress(total - others.length, total)}. ${t.import.askText[row.status === "same" ? "same" : "different"]}`}
      isWide
      onClose={onBack}
    >
      <div className={styles.content}>
        <Versions row={row} isVisible={isVisible} />
        <div>
          <Button
            icon={isVisible ? "eye-off" : "eye"}
            data-autofocus
            onClick={() => setIsVisible(!isVisible)}
          >
            {isVisible ? t.passwords.hidePassword : t.passwords.showPassword}
          </Button>
        </div>
        <div className={styles.answers}>
          {ANSWERS.map((answer) => (
            <button
              key={answer}
              type="button"
              className={styles.answer}
              onClick={() => onAnswer(isForAll ? waiting : [row], answer)}
            >
              <strong>{t.import[answer]}</strong>
              <span>{t.import[`${answer}Hint`]}</span>
            </button>
          ))}
        </div>
        <div className={styles.footer}>
          {others.length > 0 && (
            <label className={styles.all}>
              <input
                type="checkbox"
                checked={isForAll}
                onChange={(event) => setIsForAll(event.target.checked)}
              />
              {t.import.sameForAll(others.length)}
            </label>
          )}
          <Button onClick={onBack}>{t.import.back}</Button>
        </div>
      </div>
    </Modal>
  );
}
