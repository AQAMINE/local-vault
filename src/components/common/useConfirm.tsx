import { type ReactNode, useCallback, useState } from "react";
import { useTexts } from "../../i18n/LanguageProvider";
import { Button } from "./Button";
import styles from "./Form.module.css";
import { Modal } from "./Modal";

interface Question {
  title: string;
  text: string;
  /** The label of the button that goes ahead. */
  action: string;
}

export type Confirm = (question: Question) => Promise<boolean>;

/** Returns a function that asks, the window to render, and a function that closes it. */
export function useConfirm(): [Confirm, ReactNode, () => void] {
  const t = useTexts();
  const [pending, setPending] = useState<
    (Question & { answer: (isConfirmed: boolean) => void }) | null
  >(null);

  const confirm = useCallback<Confirm>(
    (question) => new Promise((answer) => setPending({ ...question, answer })),
    [],
  );

  function reply(isConfirmed: boolean) {
    pending?.answer(isConfirmed);
    setPending(null);
  }

  const dialog = pending && (
    <Modal
      title={pending.title}
      icon="triangle-alert"
      description={pending.text}
      onClose={() => reply(false)}
    >
      <div className={styles.actions}>
        <Button data-autofocus onClick={() => reply(false)}>
          {t.common.cancel}
        </Button>
        <Button variant="danger" onClick={() => reply(true)}>
          {pending.action}
        </Button>
      </div>
    </Modal>
  );
  return [confirm, dialog, () => reply(false)];
}
