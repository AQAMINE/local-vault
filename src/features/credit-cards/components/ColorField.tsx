import { Button } from "../../../components/common/Button";
import { classes } from "../../../components/common/classes";
import { useTexts } from "../../../i18n/LanguageProvider";
import styles from "./ColorField.module.css";

const COLORS = {
  black: "#1b1d22",
  silver: "#b9bec6",
  white: "#f3f1ea",
  navy: "#14264d",
  blue: "#1f56c5",
  green: "#0f7a52",
  red: "#b8242f",
  orange: "#d9661a",
  gold: "#c9a24a",
  purple: "#5b3a9e",
  pink: "#d9588f",
} as const;

const NAMES = Object.keys(COLORS) as (keyof typeof COLORS)[];

interface Props {
  label: string;
  /** The button for no color. */
  noneLabel: string;
  /** "" for no color. */
  color: string;
  onChange: (color: string) => void;
  /** Adds a button that takes the color with the camera. */
  onScan?: () => void;
}

/** Ready colors, and the color window of the browser for any other one. */
export function ColorField({ label, noneLabel, color, onChange, onScan }: Props) {
  const t = useTexts();
  const isOther = color !== "" && !NAMES.some((name) => COLORS[name] === color);
  return (
    <div role="group" aria-label={label}>
      <p className={styles.label}>{label}</p>
      <div className={styles.options}>
        <button
          type="button"
          aria-pressed={color === ""}
          className={classes(styles.none, color === "" && styles.active)}
          onClick={() => onChange("")}
        >
          {noneLabel}
        </button>
        {NAMES.map((name) => (
          <button
            key={name}
            type="button"
            title={t.colors[name]}
            aria-label={t.colors[name]}
            aria-pressed={color === COLORS[name]}
            className={classes(styles.swatch, color === COLORS[name] && styles.active)}
            onClick={() => onChange(COLORS[name])}
          >
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="16" fill={COLORS[name]} />
            </svg>
          </button>
        ))}
        <label className={classes(styles.other, isOther && styles.active)}>
          <input
            type="color"
            value={isOther ? color : "#4b7bec"}
            onChange={(event) => onChange(event.currentTarget.value.toLowerCase())}
          />
          {t.colors.other}
        </label>
        {onScan && (
          <Button icon="camera" onClick={onScan}>
            {t.cards.scanColor}
          </Button>
        )}
      </div>
    </div>
  );
}
