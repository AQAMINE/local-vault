import { SHORTCUTS } from "../../hooks/useShortcuts";
import { Icon } from "./Icon";
import styles from "./SearchField.module.css";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Puts the cursor here when the window around it opens. */
  hasFocus?: boolean;
  /** The search of a page, which the keyboard shortcut goes to. */
  hasShortcut?: boolean;
}

const PAGE_SEARCH_ID = "page-search";

/** Returns false if the current page has no search. */
export function focusPageSearch(): boolean {
  const input = document.getElementById(PAGE_SEARCH_ID);
  input?.focus();
  return input !== null;
}

export function SearchField(props: Props) {
  const { label, value, onChange, hasFocus = false, hasShortcut = false } = props;
  return (
    <div className={styles.search}>
      <Icon name="search" size={20} />
      <input
        id={hasShortcut ? PAGE_SEARCH_ID : undefined}
        aria-keyshortcuts={hasShortcut ? SHORTCUTS.search.aria : undefined}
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
