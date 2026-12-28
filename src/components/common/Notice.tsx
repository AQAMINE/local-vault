import type { ReactNode } from "react";
import { classes } from "./classes";
import { Icon, type IconName } from "./Icon";
import styles from "./Notice.module.css";

export type Tone = "success" | "error" | "info" | "warning";

export const TONE_ICONS: Record<Tone, IconName> = {
  success: "circle-check",
  error: "circle-alert",
  info: "info",
  warning: "triangle-alert",
};

/** A message inside the page or a window. */
export function Notice({
  tone,
  title,
  children,
}: {
  tone: Tone;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={classes(styles.notice, styles[tone])}
      role={tone === "error" ? "alert" : undefined}
    >
      <Icon name={TONE_ICONS[tone]} size={20} />
      <div className={styles.body}>
        {title && <strong className={styles.title}>{title}</strong>}
        {children}
      </div>
    </div>
  );
}
