import { canEditInPlace } from "../../core/vault/vault-file-access";
import type { VaultSnapshot } from "../../core/vault/vault-manager";
import type { VaultActions } from "../../hooks/useVaultActions";
import { useTexts } from "../../i18n/LanguageProvider";
import { Button } from "../common/Button";
import { Modal } from "../common/Modal";
import { OpenFileButton } from "./OpenFileButton";
import styles from "./VaultMenu.module.css";

interface Props {
  vault: VaultSnapshot;
  actions: VaultActions;
  onSettings: () => void;
  onClose: () => void;
}

/** What a phone needs less often: the file and the settings. */
export function VaultMenu({ vault, actions, onSettings, onClose }: Props) {
  const t = useTexts();
  const { isBusy } = vault;

  const closeThen = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <Modal title={t.nav.menu} icon="file-lock" hasBackdropClose onClose={onClose}>
      <div className={styles.menu}>
        <Button icon="download" disabled={isBusy} onClick={closeThen(actions.exportCopy)}>
          {t.toolbar.exportCopy}
        </Button>
        {vault.canSaveInPlace && (
          <Button icon="file-up" disabled={isBusy} onClick={closeThen(actions.saveAs)}>
            {t.toolbar.saveAs}
          </Button>
        )}
        {canEditInPlace() ? (
          <Button icon="folder-open" disabled={isBusy} onClick={closeThen(actions.pickAndOpen)}>
            {t.start.open}
          </Button>
        ) : (
          // The menu stays until a file is chosen, because it holds the file field.
          <OpenFileButton
            icon="folder-open"
            label={t.start.vaultFile}
            disabled={isBusy}
            onFile={(file) => closeThen(() => void actions.open(file))()}
          >
            {t.start.open}
          </OpenFileButton>
        )}
        <Button icon="settings" onClick={onSettings}>
          {t.nav.settings}
        </Button>
      </div>
    </Modal>
  );
}
