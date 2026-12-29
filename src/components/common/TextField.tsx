import {
  type InputHTMLAttributes,
  type Ref,
  type TextareaHTMLAttributes,
  useId,
  useState,
} from "react";
import type { FieldError } from "../../i18n/en";
import { useTexts } from "../../i18n/LanguageProvider";
import { IconButton } from "./Button";
import styles from "./Form.module.css";
import { Icon, type IconName } from "./Icon";

interface FieldProps {
  name: string;
  label: string;
  icon?: IconName;
  hint?: string;
  error?: FieldError | undefined;
}

type InputProps = FieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "type"> & {
    /** Hides the text and adds a button to show it. */
    isSecret?: boolean;
    /** For addresses, names and codes, which are read from left to right in every language. */
    isLtr?: boolean;
    ref?: Ref<HTMLInputElement>;
  };

/** An input with its label, icon, hint and error message. */
export function TextField(props: InputProps) {
  const { label, icon, hint, error, isSecret = false, isLtr = isSecret, ...rest } = props;
  const t = useTexts();
  const id = useId();
  const [isVisible, setIsVisible] = useState(!isSecret);
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        {icon && <Icon name={icon} />}
        <input
          id={id}
          dir={isLtr ? "ltr" : undefined}
          type={isVisible ? "text" : "password"}
          className={styles.input}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-help` : undefined}
          {...rest}
        />
        {isSecret && (
          <IconButton
            icon={isVisible ? "eye-off" : "eye"}
            label={isVisible ? t.common.hideText : t.common.showText}
            onClick={() => setIsVisible(!isVisible)}
          />
        )}
      </div>
      <FieldHelp id={`${id}-help`} hint={hint} error={error} />
    </div>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  ...rest
}: Omit<FieldProps, "icon"> & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <textarea
          id={id}
          className={styles.input}
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-help` : undefined}
          {...rest}
        />
      </div>
      <FieldHelp id={`${id}-help`} hint={hint} error={error} />
    </div>
  );
}

function FieldHelp({
  id,
  hint,
  error,
}: {
  id: string;
  hint: string | undefined;
  error: FieldError | undefined;
}) {
  const t = useTexts();
  if (error) {
    return (
      <p id={id} role="alert" className={styles.error}>
        <Icon name="circle-alert" size={15} />
        {t.fieldErrors[error]}
      </p>
    );
  }
  return hint ? (
    <p id={id} className={styles.hint}>
      {hint}
    </p>
  ) : null;
}
