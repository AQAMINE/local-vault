import styles from "./CoverButton.module.css";

/** Makes the whole element around it open something. That element needs a position. */
export function CoverButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.cover}
      aria-label={label}
      aria-haspopup="dialog"
      onClick={onClick}
    />
  );
}
