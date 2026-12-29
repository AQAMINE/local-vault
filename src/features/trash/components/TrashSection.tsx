import type { ReactNode } from "react";
import { Button, IconButton } from "../../../components/common/Button";
import { EmptyState } from "../../../components/common/EmptyState";
import { Icon } from "../../../components/common/Icon";
import type { Notify } from "../../../components/common/Toast";
import { useConfirm } from "../../../components/common/useConfirm";
import {
  daysLeft,
  deleteForever,
  emptyTrash,
  restoreRecord,
  TRASH_DAYS,
} from "../../../core/vault/vault-trash";
import type { VaultPayload } from "../../../core/vault/vault.types";
import type { Texts } from "../../../i18n/en";
import { useTexts } from "../../../i18n/LanguageProvider";
import { cardBrand, lastFour } from "../../credit-cards/services/card.service";
import { PasswordIcon } from "../../passwords/components/PasswordIcon";
import styles from "./TrashSection.module.css";

interface Props {
  payload: VaultPayload;
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onNotify: Notify;
}

interface Item {
  id: string;
  deletedAt: string;
  name: string;
  detail: string;
  icon: ReactNode;
}

function listItems(payload: VaultPayload, t: Texts): Item[] {
  const { deletedPasswords, deletedCards, deletedNotes } = payload;
  return [
    ...deletedPasswords.map(({ deletedAt, record }) => ({
      id: record.id,
      deletedAt,
      name: record.title,
      detail: record.username || t.trash.password,
      icon: <PasswordIcon icon={record.icon} title={record.title} />,
    })),
    ...deletedCards.map(({ deletedAt, record }) => ({
      id: record.id,
      deletedAt,
      name: t.cards.ending(
        cardBrand(record.cardNumber) ?? t.cards.otherBrand,
        lastFour(record.cardNumber),
      ),
      detail: record.holderName,
      icon: (
        <span className={styles.badge}>
          <Icon name="credit-card" size={20} />
        </span>
      ),
    })),
    ...deletedNotes.map(({ deletedAt, record }) => ({
      id: record.id,
      deletedAt,
      name: record.title,
      detail: t.notes.kind,
      icon: (
        <span className={styles.badge}>
          <Icon name="notebook-text" size={20} />
        </span>
      ),
    })),
  ].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

export function TrashSection({ payload, onChange, onNotify }: Props) {
  const t = useTexts();
  const [confirm, confirmDialog] = useConfirm();
  const items = listItems(payload, t);

  function restore(item: Item) {
    if (onChange(restoreRecord(item.id))) onNotify("success", t.trash.restored(item.name));
  }

  async function remove(item: Item) {
    const isConfirmed = await confirm({
      title: t.trash.deleteTitle,
      text: t.trash.deleteText(item.name),
      action: t.trash.deleteForever,
    });
    if (isConfirmed && onChange(deleteForever(item.id))) {
      onNotify("success", t.trash.deleted(item.name));
    }
  }

  async function empty() {
    const isConfirmed = await confirm({
      title: t.trash.emptyQuestion,
      text: t.trash.emptyWarning,
      action: t.trash.emptyAction,
    });
    if (isConfirmed && onChange(emptyTrash)) {
      onNotify("success", t.trash.emptied);
    }
  }

  return (
    <section aria-label={t.trash.title} className={styles.section}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t.trash.title}</h1>
          <p className={styles.text}>{t.trash.text(TRASH_DAYS)}</p>
        </div>
        {items.length > 0 && (
          <Button variant="danger" icon="trash-2" onClick={() => void empty()}>
            {t.trash.empty}
          </Button>
        )}
      </header>
      {items.length === 0 ? (
        <EmptyState icon="trash-2" title={t.trash.emptyTitle} text={t.trash.emptyText} />
      ) : (
        <ul className={styles.list}>
          {items.map((item) => {
            const days = daysLeft(item.deletedAt);
            return (
              <li key={item.id} aria-label={item.name} className={styles.item}>
                {item.icon}
                <div className={styles.names}>
                  <h2 className={styles.name}>
                    <bdi>{item.name}</bdi>
                  </h2>
                  <p className={styles.text}>
                    <bdi>{item.detail}</bdi> · {t.trash.daysLeft(days)}
                  </p>
                </div>
                <Button icon="rotate-ccw" onClick={() => restore(item)}>
                  {t.trash.restore}
                </Button>
                <IconButton
                  icon="trash-2"
                  label={t.trash.deleteForever}
                  tone="danger"
                  onClick={() => void remove(item)}
                />
              </li>
            );
          })}
        </ul>
      )}
      {confirmDialog}
    </section>
  );
}
