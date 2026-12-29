import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTexts } from "../../i18n/LanguageProvider";
import { IconButton } from "./Button";
import { classes } from "./classes";
import { Icon } from "./Icon";
import { TONE_ICONS, type Tone } from "./Notice";
import styles from "./Toast.module.css";

interface Message {
  tone: Tone;
  text: string;
}

export type Notify = (tone: Tone, text: string) => void;

const VISIBLE_MS = 6_000;

/** Keeps the latest message. Errors stay until the user closes them. */
export function useToast() {
  const [message, setMessage] = useState<Message | null>(null);
  const notify = useCallback<Notify>((tone, text) => setMessage({ tone, text }), []);
  const dismiss = useCallback(() => setMessage(null), []);

  useEffect(() => {
    if (!message || message.tone === "error") return;
    const timer = setTimeout(dismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, dismiss]);

  return { message, notify, dismiss };
}

export function Toast({ message, onDismiss }: { message: Message | null; onDismiss: () => void }) {
  const t = useTexts();
  const region = useRef<HTMLDivElement>(null);

  // A popover is drawn above open windows, but only above those opened before it.
  useLayoutEffect(() => {
    region.current?.hidePopover?.();
    region.current?.showPopover?.();
  }, [message]);

  return (
    <div
      ref={region}
      popover="manual"
      className={styles.region}
      role={message?.tone === "error" ? "alert" : "status"}
    >
      {message && (
        <div key={message.text} className={classes(styles.toast, styles[message.tone])}>
          <Icon name={TONE_ICONS[message.tone]} size={20} />
          <span className={styles.text}>{message.text}</span>
          <IconButton icon="x" label={t.common.dismiss} onClick={onDismiss} />
        </div>
      )}
    </div>
  );
}
