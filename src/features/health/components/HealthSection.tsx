import { useEffect, useState } from "react";
import { Button } from "../../../components/common/Button";
import { classes } from "../../../components/common/classes";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon, type IconName } from "../../../components/common/Icon";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { PasswordIcon } from "../../passwords/components/PasswordIcon";
import {
  type PasswordEditorProps,
  usePasswordEditor,
} from "../../passwords/components/usePasswordEditor";
import { checkPasswordHealth, type HealthItem, type Problem } from "../password-health";
import styles from "./HealthSection.module.css";

const PROBLEMS: readonly { problem: Problem; text: `${Problem}Text`; icon: IconName }[] = [
  { problem: "weak", text: "weakText", icon: "triangle-alert" },
  { problem: "reused", text: "reusedText", icon: "repeat" },
  { problem: "old", text: "oldText", icon: "clock-alert" },
];

export function HealthSection(props: PasswordEditorProps) {
  const { records } = props;
  const t = useTexts();
  /** Null until the first check is ready. */
  const [items, setItems] = useState<readonly HealthItem[] | null>(null);
  const [filter, setFilter] = useState<Problem | null>(null);
  const [edit, form] = usePasswordEditor(props);

  useEffect(() => {
    const controller = new AbortController();
    void checkPasswordHealth(records, controller.signal).then((result) => {
      if (result && !controller.signal.aborted) setItems(result);
    });
    return () => controller.abort();
  }, [records]);

  const shown = (items ?? []).filter(({ problems }) => !filter || problems.includes(filter));

  return (
    <section aria-label={t.health.title} className={styles.section}>
      <header>
        <h1 className={styles.title}>{t.health.title}</h1>
        <p className={styles.text}>{t.health.text}</p>
      </header>

      {items === null && <p role="status">{t.health.checking}</p>}

      {items && items.length > 0 && (
        <>
          <div role="group" aria-label={t.health.filter} className={styles.tiles}>
            {PROBLEMS.map(({ problem, text, icon }) => {
              const amount = items.filter(({ problems }) => problems.includes(problem)).length;
              return (
                <button
                  key={problem}
                  type="button"
                  aria-pressed={filter === problem}
                  className={classes(styles.tile, filter === problem && styles.active)}
                  onClick={() => setFilter(filter === problem ? null : problem)}
                >
                  <span className={styles.label}>
                    <Icon name={icon} /> {t.health[problem]}
                  </span>
                  <span className={styles.amount}>{amount}</span>
                  <span className={styles.text}>{t.health[text]}</span>
                </button>
              );
            })}
          </div>
          <ul className={styles.list}>
            {shown.map((item) => {
              const record = records.find(({ id }) => id === item.id);
              return (
                record && (
                  <HealthRow
                    key={item.id}
                    item={item}
                    record={record}
                    onEdit={() => edit(item.id)}
                  />
                )
              );
            })}
          </ul>
          {shown.length === 0 && <p className={styles.text}>{t.health.noMatch}</p>}
        </>
      )}

      {items?.length === 0 && (
        <EmptyState
          icon="shield-check"
          title={records.length === 0 ? t.health.nothingTitle : t.health.fineTitle}
          text={records.length === 0 ? t.health.nothingText : t.health.fineText}
        />
      )}
      {form}
    </section>
  );
}

interface RowProps {
  item: HealthItem;
  record: PasswordRecord;
  onEdit: () => void;
}

function HealthRow({ item, record, onEdit }: RowProps) {
  const t = useTexts();
  const { sharedWith } = item;
  return (
    <li aria-label={record.title} className={styles.item}>
      <PasswordIcon icon={record.icon} title={record.title} />
      <div className={styles.names}>
        <h2 className={styles.name}>
          <bdi>{record.title}</bdi>
        </h2>
        {sharedWith.length > 0 && (
          <p className={styles.text}>
            {t.health.sameAs(sharedWith.slice(0, 2), sharedWith.length - 2)}
          </p>
        )}
      </div>
      <p className={styles.chips}>
        {PROBLEMS.filter(({ problem }) => item.problems.includes(problem)).map(({ problem }) => (
          <span key={problem} className={classes(styles.chip, styles[problem])}>
            {t.health[problem]}
          </span>
        ))}
      </p>
      <Button icon="pencil" onClick={onEdit}>
        {t.health.change}
      </Button>
    </li>
  );
}
