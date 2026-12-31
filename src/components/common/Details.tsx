import { type ReactNode, useState } from "react";
import { IconButton } from "./Button";
import { classes } from "./classes";
import styles from "./Details.module.css";

/** The fields of one record, in a window on a phone. */
export function Details({ children }: { children: ReactNode }) {
  return <div className={styles.details}>{children}</div>;
}

interface RowProps {
  label: string;
  value: string;
  /** Hides the value until it is asked for. */
  secret?: { show: string; hide: string; mask?: string };
  copy?: { label: string; onCopy: () => void };
  /** An address that was already checked. */
  link?: string | null;
  /** For numbers, names and codes, which are read from left to right in every language. */
  isLtr?: boolean;
  /** Free text, where every line can be in another language. */
  isText?: boolean;
}

export function DetailRow(props: RowProps) {
  const { label, value, secret, copy, link, isLtr = false, isText = false } = props;
  const [isVisible, setIsVisible] = useState(!secret);
  // The mask has a fixed length, so it does not reveal the real one.
  const text = isVisible ? value : (secret?.mask ?? "••••••••");
  return (
    <div className={styles.row}>
      <div className={styles.text}>
        <p className={styles.label}>{label}</p>
        <p className={classes(styles.value, isText && styles.free)}>
          {link ? (
            <a dir="ltr" href={link} target="_blank" rel="noopener noreferrer">
              {text}
            </a>
          ) : (
            <bdi dir={isLtr ? "ltr" : undefined}>{text}</bdi>
          )}
        </p>
      </div>
      {secret && (
        <IconButton
          icon={isVisible ? "eye-off" : "eye"}
          label={isVisible ? secret.hide : secret.show}
          onClick={() => setIsVisible(!isVisible)}
        />
      )}
      {copy && <IconButton icon="copy" label={copy.label} onClick={copy.onCopy} />}
    </div>
  );
}
