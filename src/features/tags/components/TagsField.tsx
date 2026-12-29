import { type KeyboardEvent, useId, useRef } from "react";
import { Icon } from "../../../components/common/Icon";
import { TextField } from "../../../components/common/TextField";
import { MAX_TAG_CHARS, MAX_TAGS } from "../../../core/vault/vault-schema";
import { useTexts } from "../../../i18n/LanguageProvider";
import { addTags, suggestTags } from "../tags";
import styles from "./Tags.module.css";

const MAX_SUGGESTIONS = 8;

/** The name of the text field. Text without Enter after it counts when the form is submitted. */
export const TYPED_TAG = "typedTag";

interface Props {
  tags: readonly string[];
  /** The tags that the vault already has. */
  known: readonly string[];
  onChange: (tags: string[]) => void;
}

export function TagsField({ tags, known, onChange }: Props) {
  const t = useTexts();
  const labelId = useId();
  const input = useRef<HTMLInputElement>(null);

  const suggestions = suggestTags(tags, known, t.tags.suggestions).slice(0, MAX_SUGGESTIONS);

  function change(next: string[]) {
    onChange(next);
    // Tells the window that the form has something that could be lost.
    input.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const { value } = event.currentTarget;
    const isDone = event.key === "Enter" || event.key === "," || event.key === "،";
    if (!isDone || event.nativeEvent.isComposing || value.trim() === "") return;
    event.preventDefault();
    event.currentTarget.value = "";
    change(addTags(tags, value, known));
  }

  return (
    <div role="group" aria-labelledby={labelId} className={styles.field}>
      <p id={labelId} className={styles.label}>
        {t.tags.label}
      </p>
      {tags.length > 0 && (
        <ul className={styles.tags}>
          {tags.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                className={styles.chosen}
                aria-label={t.tags.remove(tag)}
                title={t.tags.remove(tag)}
                onClick={() => {
                  change(tags.filter((one) => one !== tag));
                  input.current?.focus();
                }}
              >
                <bdi>{tag}</bdi>
                <Icon name="x" size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* Hidden and not removed, so that the last tag can still tell the form about a change. */}
      <div hidden={tags.length >= MAX_TAGS}>
        <TextField
          ref={input}
          name={TYPED_TAG}
          label={t.tags.add}
          icon="tag"
          hint={t.tags.hint}
          maxLength={MAX_TAG_CHARS}
          onKeyDown={onKeyDown}
        />
      </div>
      {suggestions.length > 0 && (
        <ul className={styles.tags}>
          {suggestions.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                className={styles.suggestion}
                aria-label={t.tags.use(tag)}
                onClick={() => change(addTags(tags, tag))}
              >
                <Icon name="plus" size={15} />
                <bdi>{tag}</bdi>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
