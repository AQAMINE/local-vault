import { canEditInPlace } from "../../core/vault/vault-file-access";
import type { VaultSnapshot } from "../../core/vault/vault-manager";
import { BankCard } from "../../features/credit-cards/components/BankCard";
import type { VaultActions } from "../../hooks/useVaultActions";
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
  const isLocked = vault.status === "locked";
  const openVariant = isLocked ? "plain" : "primary";

  return (
    <section className={styles.start}>
      <div className={styles.intro}>
        <h1 className={styles.title}>Your passwords and cards, in one file you keep.</h1>
        <p className={styles.text}>
          The file is encrypted on this computer with your master password. Nothing is sent
          anywhere.
        </p>

        {isLocked && (
          <div className={styles.locked}>
            <span className={styles.badge}>
              <Icon name="lock" size={20} />
            </span>
            <div className={styles.file}>
              <h2 className={styles.name}>{vault.fileName}</h2>
              <p className={styles.state}>
                {vault.hasDraft
                  ? "Locked. Your unsaved changes are kept, encrypted, until you close this page."
                  : "Locked"}
              </p>
            </div>
            <Button variant="primary" icon="lock-open" disabled={vault.isBusy} onClick={onUnlock}>
              Unlock
            </Button>
          </div>
        )}

        <div className={styles.buttons}>
          {vault.hasDraft ? (
            <Button icon="trash-2" onClick={actions.discardDraft}>
              Discard unsaved changes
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
                    Open vault
                  </Button>
                  <Button icon="plus" disabled={vault.isBusy} onClick={onCreate}>
                    Create new vault
                  </Button>
                  <OpenFileButton icon="file-up" disabled={vault.isBusy} onFile={actions.open}>
                    Import a copy
                  </OpenFileButton>
                </>
              ) : (
                <>
                  <OpenFileButton
                    icon="folder-open"
                    variant={openVariant}
                    disabled={vault.isBusy}
                    onFile={actions.open}
                  >
                    Open vault
                  </OpenFileButton>
                  <Button icon="plus" disabled={vault.isBusy} onClick={onCreate}>
                    Create new vault
                  </Button>
                </>
              )}
            </>
          )}
        </div>
        {canEditInPlace() && !vault.hasDraft && (
          <p className={styles.hint}>
            Open vault saves back to the same file. Import a copy leaves the original untouched.
          </p>
        )}
      </div>

      <div className={styles.cards} aria-hidden="true">
        {[2, 1, 0].map((art) => (
          <div key={art} className={styles.card}>
            <BankCard
              brand="Local Vault"
              number="•••• •••• •••• ••••"
              holderName="Your name"
              expiry="MM/YYYY"
              art={art}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
