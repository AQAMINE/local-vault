import type { ButtonHTMLAttributes } from "react";
import styles from "./Button.module.css";
import { classes } from "./classes";
import { Icon, type IconName } from "./Icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "plain" | "danger";
  icon?: IconName;
}

export function Button({ variant = "plain", icon, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={classes(styles.button, styles[variant])} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  /** Read by screen readers, and shown when the pointer rests on the button. */
  label: string;
  isFilled?: boolean;
  tone?: "plain" | "danger";
}

export function IconButton({
  icon,
  label,
  isFilled = false,
  tone = "plain",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={classes(styles.iconButton, tone === "danger" && styles.iconDanger)}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} isFilled={isFilled} />
    </button>
  );
}
