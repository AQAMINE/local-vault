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

function listItems({ deletedPasswords, deletedCards }: VaultPayload): Item[] {
  return [
    ...deletedPasswords.map(({ deletedAt, record }) => ({
      id: record.id,
      deletedAt,
      name: record.title,
      detail: record.username || "Password",
      icon: <PasswordIcon icon={record.icon} title={record.title} />,
    })),
    ...deletedCards.map(({ deletedAt, record }) => ({
      id: record.id,
      deletedAt,
      name: `${cardBrand(record.cardNumber)} ending in ${lastFour(record.cardNumber)}`,
      detail: record.holderName,
      icon: (
        <span className={styles.badge}>
          <Icon name="credit-card" size={20} />
        </span>
      ),
    })),
  ].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

export function TrashSection({ payload, onChange, onNotify }: Props) {
  const [confirm, confirmDialog] = useConfirm();
  const items = listItems(payload);

  function restore(item: Item) {
    if (onChange(restoreRecord(item.id))) onNotify("success", `${item.name} is back.`);
  }

  async function remove(item: Item) {
    const isConfirmed = await confirm({
      title: "Delete it forever?",
      text: `${item.name} cannot be restored after you save the vault.`,
      action: "Delete forever",
    });
    if (isConfirmed && onChange(deleteForever(item.id))) {
      onNotify("success", `${item.name} was deleted. Save to make it final.`);
    }
  }

  async function empty() {
    const isConfirmed = await confirm({
      title: "Empty the trash?",
      text: "Nothing in it can be restored after you save the vault.",
      action: "Delete everything",
    });
    if (isConfirmed && onChange(emptyTrash)) {
      onNotify("success", "The trash is empty. Save to make it final.");
    }
  }

  return (
    <section aria-label="Trash" className={styles.section}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Trash</h1>
          <p className={styles.text}>Deleted items stay here for {TRASH_DAYS} days.</p>
        </div>
        {items.length > 0 && (
          <Button variant="danger" icon="trash-2" onClick={() => void empty()}>
            Empty trash
          </Button>
        )}
      </header>
      {items.length === 0 ? (
        <EmptyState
          icon="trash-2"
          title="The trash is empty"
          text="If you delete a password or a card by mistake, you can bring it back from here."
        />
      ) : (
        <ul className={styles.list}>
          {items.map((item) => {
            const days = daysLeft(item.deletedAt);
            return (
              <li key={item.id} aria-label={item.name} className={styles.item}>
                {item.icon}
                <div className={styles.names}>
                  <h2 className={styles.name}>{item.name}</h2>
                  <p className={styles.text}>
                    {item.detail} · {days === 1 ? "1 day left" : `${days} days left`}
                  </p>
                </div>
                <Button icon="rotate-ccw" onClick={() => restore(item)}>
                  Restore
                </Button>
                <IconButton
                  icon="trash-2"
                  label="Delete forever"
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
