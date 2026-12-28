import {
  type InputHTMLAttributes,
  type Ref,
  type TextareaHTMLAttributes,
  useId,
  useState,
} from "react";
import { IconButton } from "./Button";
import styles from "./Form.module.css";
import { Icon, type IconName } from "./Icon";

interface FieldProps {
  name: string;
  label: string;
  icon?: IconName;
  hint?: string;
  error?: string | undefined;
}

type InputProps = FieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "type"> & {
    /** Hides the text and adds a button to show it. */
    isSecret?: boolean;
    ref?: Ref<HTMLInputElement>;
  };

/** An input with its label, icon, hint and error message. */
export function TextField({ label, icon, hint, error, isSecret = false, ...rest }: InputProps) {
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
            label={isVisible ? "Hide text" : "Show text"}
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
  error: string | undefined;
}) {
  if (error) {
    return (
      <p id={id} role="alert" className={styles.error}>
        <Icon name="circle-alert" size={15} />
        {error}
      </p>
    );
  }
  return hint ? (
    <p id={id} className={styles.hint}>
      {hint}
    </p>
  ) : null;
}
