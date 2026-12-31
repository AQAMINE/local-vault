import { classes } from "./classes";
import styles from "./Choice.module.css";
import { Icon, type IconName } from "./Icon";

interface Option<T> {
  value: T;
  label: string;
  icon?: IconName;
}

interface Props<T> {
  label: string;
  /** Shows the label above the options. Otherwise only screen readers get it. */
  hasVisibleLabel?: boolean;
  /** Keeps the options on one line on a phone, to push aside with a finger. */
  isOneLine?: boolean;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of rounded options of which one is active. */
export function Choice<T extends string | number>(props: Props<T>) {
  return (
    <div role="group" aria-label={props.label}>
      {props.hasVisibleLabel && <p className={styles.label}>{props.label}</p>}
      <div className={classes(styles.options, props.isOneLine && styles.oneLine)}>
        {props.options.map(({ value, label, icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === props.value}
            className={classes(styles.option, value === props.value && styles.active)}
            onClick={() => props.onChange(value)}
          >
            {icon && <Icon name={icon} size={16} />}
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
