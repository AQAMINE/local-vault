import { createElement } from "react";
import { findIcon } from "../icons/find-icons";
import styles from "./PasswordIcon.module.css";

/** Black or white, whichever is easier to see on the color. */
function contrastColor(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  return red! * 0.299 + green! * 0.587 + blue! * 0.114 > 160 ? "#111111" : "#ffffff";
}

/** Decorative: the element around it must carry the name. */
export function PasswordIcon({ icon: id, title }: { icon: string; title: string }) {
  const icon = findIcon(id);
  return (
    <span className={styles.badge} aria-hidden="true">
      {!icon && [...title.trim()][0]?.toUpperCase()}
      {icon && "path" in icon && (
        <svg viewBox="0 0 48 48" className={styles.brand} data-icon={id}>
          <rect width="48" height="48" fill={icon.color} />
          <path
            d={icon.path}
            fill={contrastColor(icon.color)}
            transform="translate(13 13) scale(0.9167)"
          />
        </svg>
      )}
      {icon && "shapes" in icon && (
        <svg viewBox="0 0 24 24" className={styles.general} data-icon={id}>
          {icon.shapes.map(([tag, attributes], index) =>
            createElement(tag, { key: index, ...attributes }),
          )}
        </svg>
      )}
    </span>
  );
}
