import { type FormEvent, type ReactNode, useEffect, useRef } from "react";
import { useTexts } from "../../i18n/LanguageProvider";
import { Button } from "./Button";
import styles from "./Form.module.css";
import type { IconName } from "./Icon";
import { Modal } from "./Modal";
import { Notice } from "./Notice";
import { useConfirm } from "./useConfirm";

interface Props {
  title: string;
  icon: IconName;
  description?: ReactNode;
  submitLabel: string;
  submitIcon?: IconName;
  /** Shows a spinner and blocks the fields. */
  isBusy?: boolean;
  /** An error about the whole form. */
  error?: string | null;
  /** Asks before closing if something was typed. */
  protectsTyping?: boolean;
  /** Empties the form on submit, so a master password does not stay in it. */
  clearsOnSubmit?: boolean;
  onSubmit: (fields: FormData) => void;
  onClose: () => void;
  children: ReactNode;
}

/** The browser holds the typed values, so they never enter React state. */
export function FormDialog(props: Props) {
  const { isBusy = false, protectsTyping = false, clearsOnSubmit = false } = props;
  const t = useTexts();
  const hasTyped = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const [confirm, confirmDialog] = useConfirm();

  // Blocked fields lose the focus, so give it back when the work has ended.
  useEffect(() => {
    if (!isBusy) form.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [isBusy]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (clearsOnSubmit) event.currentTarget.reset();
    props.onSubmit(fields);
  }

  async function close() {
    const canClose =
      !protectsTyping ||
      !hasTyped.current ||
      (await confirm({
        title: t.common.discardTitle,
        text: t.common.discardText,
        action: t.common.discard,
      }));
    if (canClose) props.onClose();
  }

  return (
    <>
      <Modal
        title={props.title}
        icon={props.icon}
        description={props.description}
        onClose={() => void close()}
      >
        <form
          ref={form}
          className={styles.form}
          aria-label={props.title}
          autoComplete="off"
          noValidate
          onSubmit={submit}
          onInput={() => (hasTyped.current = true)}
        >
          {props.error && <Notice tone="error">{props.error}</Notice>}
          <fieldset className={styles.fields} disabled={isBusy}>
            {props.children}
          </fieldset>
          <div className={styles.actions}>
            <Button onClick={() => void close()}>{t.common.cancel}</Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isBusy}
              icon={isBusy ? "loader-circle" : (props.submitIcon ?? "circle-check")}
            >
              {isBusy ? t.common.working : props.submitLabel}
            </Button>
          </div>
        </form>
      </Modal>
      {confirmDialog}
    </>
  );
}
