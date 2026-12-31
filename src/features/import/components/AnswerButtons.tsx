import { classes } from "../../../components/common/classes";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { Answer } from "../password-import";
import styles from "./AnswerButtons.module.css";

export const ANSWERS = ["replace", "keepBoth", "skip"] as const;

interface Props {
  label: string;
  /** Undefined as long as nothing was chosen. */
  value?: Answer | undefined;
  onAnswer: (answer: Answer) => void;
}

/** The three answers for a duplicate, small enough for a row of the list. */
export function AnswerButtons({ label, value, onAnswer }: Props) {
  const t = useTexts();
  return (
    <div role="group" aria-label={label} className={styles.group}>
      {ANSWERS.map((answer) => (
        <button
          key={answer}
          type="button"
          title={t.import[`${answer}Hint`]}
          aria-pressed={answer === value}
          className={classes(styles.button, answer === value && styles.active)}
          onClick={() => onAnswer(answer)}
        >
          {t.import[answer]}
        </button>
      ))}
    </div>
  );
}
