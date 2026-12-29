import { Icon } from "./Icon";
import styles from "./SearchField.module.css";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Puts the cursor here when the window around it opens. */
  hasFocus?: boolean;
}

export function SearchField({ label, value, onChange, hasFocus = false }: Props) {
  return (
    <div className={styles.search}>
      <Icon name="search" size={20} />
      <input
        type="search"
        className={styles.input}
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        spellCheck={false}
        data-autofocus={hasFocus || undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
