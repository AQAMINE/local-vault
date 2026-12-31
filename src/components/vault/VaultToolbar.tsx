import { useState } from "react";
import { backupReminder } from "../../core/vault/vault-backup";
import { canEditInPlace } from "../../core/vault/vault-file-access";
import type { VaultSnapshot } from "../../core/vault/vault-manager";
import type { VaultActions } from "../../hooks/useVaultActions";
import { useTexts } from "../../i18n/LanguageProvider";
import { SHORTCUTS } from "../../hooks/useShortcuts";
import { Button } from "../common/Button";
import { classes } from "../common/classes";
import { Icon } from "../common/Icon";
import { Notice } from "../common/Notice";
import { OpenFileButton } from "./OpenFileButton";
import styles from "./VaultToolbar.module.css";

export function VaultToolbar({ vault, actions }: { vault: VaultSnapshot; actions: VaultActions }) {
  const t = useTexts();
  const { isBusy, isDirty } = vault;
  return (
    <>
      <div role="toolbar" aria-label={t.toolbar.label} className={styles.toolbar}>
        <div className={styles.file}>
          <Icon name="file-lock" size={22} />
          <div>
            <p className={styles.name}>
              <bdi>{vault.fileName}</bdi>
            </p>
            <p className={classes(styles.state, isDirty && styles.dirty)}>
              {isBusy ? t.common.working : isDirty ? t.toolbar.unsaved : t.toolbar.saved}
            </p>
          </div>
        </div>
        <div className={styles.buttons}>
          {canEditInPlace() ? (
            <Button icon="folder-open" disabled={isBusy} onClick={actions.pickAndOpen}>
              {t.toolbar.open}
            </Button>
          ) : (
            <OpenFileButton
              icon="folder-open"
              label={t.start.vaultFile}
              disabled={isBusy}
              onFile={actions.open}
            >
              {t.toolbar.open}
            </OpenFileButton>
          )}
          <Button icon="download" disabled={isBusy} onClick={actions.exportCopy}>
            {t.toolbar.exportCopy}
          </Button>
          {vault.canSaveInPlace && (
            <Button icon="file-up" disabled={isBusy} onClick={actions.saveAs}>
              {t.toolbar.saveAs}
            </Button>
          )}
          <Button
            icon="save"
            variant="primary"
            disabled={isBusy}
            aria-keyshortcuts={SHORTCUTS.save.aria}
            title={SHORTCUTS.save.label}
            onClick={actions.save}
          >
            {t.toolbar.save}
          </Button>
        </div>
      </div>
      <VaultNotices vault={vault} actions={actions} />
      {vault.pendingExportName && (
        <Notice tone="info" title={t.toolbar.exportTitle(vault.pendingExportName)}>
          <div className={styles.question}>
            <span>{t.toolbar.exportText}</span>
            <Button icon="circle-check" onClick={actions.confirmExport}>
              {t.toolbar.exportConfirm}
            </Button>
          </div>
        </Notice>
      )}
    </>
  );
}

/** What the user should know about the file, on every screen. */
export function VaultNotices({ vault, actions }: { vault: VaultSnapshot; actions: VaultActions }) {
  const t = useTexts();
  const { isBusy, payload } = vault;
  const [isReminderHidden, setIsReminderHidden] = useState(false);
  const reminder =
    payload && !isReminderHidden && !vault.pendingExportName ? backupReminder(payload) : null;
  return (
    <>
      {vault.isPasswordChangePending && (
        <Notice tone="warning" title={t.toolbar.passwordTitle}>
          {t.toolbar.passwordText(vault.fileName)}
        </Notice>
      )}
      {reminder && (
        <Notice
          tone="warning"
          title={reminder === "never" ? t.toolbar.noBackup : t.toolbar.oldBackup}
        >
          <div className={styles.question}>
            <span>{t.toolbar.backupText}</span>
            <div className={styles.buttons}>
              <Button onClick={() => setIsReminderHidden(true)}>{t.toolbar.notNow}</Button>
              <Button icon="download" disabled={isBusy} onClick={actions.exportCopy}>
                {t.toolbar.makeBackup}
              </Button>
            </div>
          </div>
        </Notice>
      )}
    </>
  );
}
