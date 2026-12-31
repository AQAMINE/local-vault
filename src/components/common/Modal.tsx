import { type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef } from "react";
import { useTexts } from "../../i18n/LanguageProvider";
import { IconButton } from "./Button";
import { classes } from "./classes";
import { Icon, type IconName } from "./Icon";
import styles from "./Modal.module.css";

interface Props {
  title: string;
  icon: IconName;
  /** A short sentence under the title. */
  description?: ReactNode;
  /** For windows with a list. */
  isWide?: boolean;
  /** Called for the close button and the Escape key. The parent decides what happens. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * Uses the browser's own dialog, which keeps the keyboard focus inside and makes
 * the page behind it unusable. Mark the first field with data-autofocus.
 */
export function Modal({ title, icon, description, isWide = false, onClose, children }: Props) {
  const t = useTexts();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => element?.close();
  }, []);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      className={classes(styles.dialog, isWide && styles.wide)}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <header className={styles.header}>
        <span className={styles.badge}>
          <Icon name={icon} size={20} />
        </span>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <IconButton icon="x" label={t.common.close} onClick={onClose} />
      </header>
      {description && (
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      )}
      {children}
    </dialog>
  );
}
