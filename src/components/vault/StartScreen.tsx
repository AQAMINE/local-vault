import { canEditInPlace } from "../../core/vault/vault-file-access";
import type { VaultSnapshot } from "../../core/vault/vault-manager";
import { BankCard } from "../../features/credit-cards/components/BankCard";
import type { VaultActions } from "../../hooks/useVaultActions";
import { useTexts } from "../../i18n/LanguageProvider";
import { Button } from "../common/Button";
import { Icon } from "../common/Icon";
import { OpenFileButton } from "./OpenFileButton";
import styles from "./StartScreen.module.css";

interface Props {
  vault: VaultSnapshot;
  actions: VaultActions;
  onUnlock: () => void;
  onCreate: () => void;
}

export function StartScreen({ vault, actions, onUnlock, onCreate }: Props) {
  const t = useTexts();
  const isLocked = vault.status === "locked";
  const openVariant = isLocked ? "plain" : "primary";

  return (
    <section className={styles.start}>
      <div className={styles.intro}>
        <h1 className={styles.title}>{t.start.title}</h1>
        <p className={styles.text}>{t.start.text}</p>

        {isLocked && (
          <div className={styles.locked}>
            <span className={styles.badge}>
              <Icon name="lock" size={20} />
            </span>
            <div className={styles.file}>
              <h2 className={styles.name}>
                <bdi>{vault.fileName}</bdi>
              </h2>
              <p className={styles.state}>
                {vault.hasDraft ? t.start.lockedWithDraft : t.start.locked}
              </p>
            </div>
            <Button variant="primary" icon="lock-open" disabled={vault.isBusy} onClick={onUnlock}>
              {t.start.unlock}
            </Button>
          </div>
        )}

        <div className={styles.buttons}>
          {vault.hasDraft ? (
            <Button icon="trash-2" onClick={actions.discardDraft}>
              {t.start.discardDraft}
            </Button>
          ) : (
            <>
              {canEditInPlace() ? (
                <>
                  <Button
                    icon="folder-open"
                    variant={openVariant}
                    disabled={vault.isBusy}
                    onClick={actions.pickAndOpen}
                  >
                    {t.start.open}
                  </Button>
                  <Button icon="plus" disabled={vault.isBusy} onClick={onCreate}>
                    {t.start.create}
                  </Button>
                  <OpenFileButton
                    icon="file-up"
                    label={t.start.vaultFile}
                    disabled={vault.isBusy}
                    onFile={actions.open}
                  >
                    {t.start.importCopy}
                  </OpenFileButton>
                </>
              ) : (
                <>
                  <OpenFileButton
                    icon="folder-open"
                    label={t.start.vaultFile}
                    variant={openVariant}
                    disabled={vault.isBusy}
                    onFile={actions.open}
                  >
                    {t.start.open}
                  </OpenFileButton>
                  <Button icon="plus" disabled={vault.isBusy} onClick={onCreate}>
                    {t.start.create}
                  </Button>
                </>
              )}
            </>
          )}
        </div>
        {canEditInPlace() && !vault.hasDraft && <p className={styles.hint}>{t.start.hint}</p>}
      </div>

      <div className={styles.cards} aria-hidden="true">
        {[2, 1, 0].map((art) => (
          <div key={art} className={styles.card}>
            <BankCard
              brand="Local Vault"
              number="•••• •••• •••• ••••"
              holderName={t.start.sampleName}
              expiry="MM/YYYY"
              art={art}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
