import { useEffect, useState } from "react";
import { Button } from "../../../components/common/Button";
import { classes } from "../../../components/common/classes";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon, type IconName } from "../../../components/common/Icon";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { PasswordIcon } from "../../passwords/components/PasswordIcon";
import {
  type PasswordEditorProps,
  usePasswordEditor,
} from "../../passwords/components/usePasswordEditor";
import { checkPasswordHealth, type HealthItem, type Problem } from "../password-health";
import styles from "./HealthSection.module.css";

const PROBLEMS: readonly { problem: Problem; label: string; text: string; icon: IconName }[] = [
  { problem: "weak", label: "Weak", text: "Easy to guess", icon: "triangle-alert" },
  { problem: "reused", label: "Reused", text: "Same password twice or more", icon: "repeat" },
  { problem: "old", label: "Old", text: "Not changed for a year", icon: "clock-alert" },
];

export function HealthSection(props: PasswordEditorProps) {
  const { records } = props;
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
    <section aria-label="Password health" className={styles.section}>
      <header>
        <h1 className={styles.title}>Password health</h1>
        <p className={styles.text}>
          Change a password on the website first, then here. Everything is checked on this computer.
        </p>
      </header>

      {items === null && <p role="status">Checking your passwords…</p>}

      {items && items.length > 0 && (
        <>
          <div role="group" aria-label="Filter" className={styles.tiles}>
            {PROBLEMS.map(({ problem, label, text, icon }) => {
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
                    <Icon name={icon} /> {label}
                  </span>
                  <span className={styles.amount}>{amount}</span>
                  <span className={styles.text}>{text}</span>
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
          {shown.length === 0 && <p className={styles.text}>No password has this problem.</p>}
        </>
      )}

      {items?.length === 0 && (
        <EmptyState
          icon="shield-check"
          title={records.length === 0 ? "Nothing to check yet" : "No problems found"}
          text={
            records.length === 0
              ? "Add or import passwords, and this page shows which ones to change first."
              : "No password is weak, reused or older than a year. This page cannot tell whether a website lost your password."
          }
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
  const [first, second, ...others] = item.sharedWith;
  return (
    <li aria-label={record.title} className={styles.item}>
      <PasswordIcon icon={record.icon} title={record.title} />
      <div className={styles.names}>
        <h2 className={styles.name}>{record.title}</h2>
        {first && (
          <p className={styles.text}>
            Same as {first}
            {second && `, ${second}`}
            {others.length > 0 && ` and ${others.length} more`}
          </p>
        )}
      </div>
      <p className={styles.chips}>
        {PROBLEMS.filter(({ problem }) => item.problems.includes(problem)).map(
          ({ problem, label }) => (
            <span key={problem} className={classes(styles.chip, styles[problem])}>
              {label}
            </span>
          ),
        )}
      </p>
      <Button icon="pencil" onClick={onEdit}>
        Change
      </Button>
    </li>
  );
}
