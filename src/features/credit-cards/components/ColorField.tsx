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
  /** "" for a drawing instead of a color. */
  color: string;
  onChange: (color: string) => void;
  onScan: () => void;
}

/** Ready colors, and the color window of the browser for any other one. */
export function ColorField({ color, onChange, onScan }: Props) {
  const t = useTexts();
  const isOther = color !== "" && !NAMES.some((name) => COLORS[name] === color);
  return (
    <div role="group" aria-label={t.cards.color}>
      <p className={styles.label}>{t.cards.color}</p>
      <div className={styles.options}>
        <button
          type="button"
          aria-pressed={color === ""}
          className={classes(styles.drawing, color === "" && styles.active)}
          onClick={() => onChange("")}
        >
          {t.cards.drawing}
        </button>
        {NAMES.map((name) => (
          <button
            key={name}
            type="button"
            title={t.cards.colors[name]}
            aria-label={t.cards.colors[name]}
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
          {t.cards.otherColor}
        </label>
        <Button icon="camera" onClick={onScan}>
          {t.cards.scanColor}
        </Button>
      </div>
    </div>
  );
}
