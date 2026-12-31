import type { ReactNode } from "react";
import { useIsPhone } from "../../hooks/useIsPhone";
import { Button } from "./Button";
import { Icon } from "./Icon";
import styles from "./SectionHeader.module.css";

interface Props {
  title: string;
  addLabel: string;
  onAdd: () => void;
  /** An empty list shows its own button on a phone. */
  isEmpty: boolean;
  /** Other buttons of the page. */
  children?: ReactNode;
}

/** The title of a page. On a phone, the button to add is at the bottom, near the thumb. */
export function SectionHeader({ title, addLabel, onAdd, isEmpty, children }: Props) {
  const isPhone = useIsPhone();
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.buttons}>
        {children}
        {!isPhone && (
          <Button variant="primary" icon="plus" onClick={onAdd}>
            {addLabel}
          </Button>
        )}
      </div>
      {isPhone && !isEmpty && (
        <button type="button" className={styles.add} aria-label={addLabel} onClick={onAdd}>
          <Icon name="plus" size={26} />
        </button>
      )}
    </header>
  );
}
