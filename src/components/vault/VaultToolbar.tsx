import { useState } from "react";
import { backupReminder } from "../../core/vault/vault-backup";
import { canEditInPlace } from "../../core/vault/vault-file-access";
import type { VaultSnapshot } from "../../core/vault/vault-manager";
import type { VaultActions } from "../../hooks/useVaultActions";
import { Button } from "../common/Button";
import { classes } from "../common/classes";
import { Icon } from "../common/Icon";
import { Notice } from "../common/Notice";
import { OpenFileButton } from "./OpenFileButton";
import styles from "./VaultToolbar.module.css";

export function VaultToolbar({ vault, actions }: { vault: VaultSnapshot; actions: VaultActions }) {
  const { isBusy, isDirty, payload } = vault;
  const [isReminderHidden, setIsReminderHidden] = useState(false);
  const reminder =
    payload && !isReminderHidden && !vault.pendingExportName ? backupReminder(payload) : null;
  return (
    <>
      <div role="toolbar" aria-label="Vault actions" className={styles.toolbar}>
        <div className={styles.file}>
          <Icon name="file-lock" size={22} />
          <div>
            <p className={styles.name}>{vault.fileName}</p>
            <p className={classes(styles.state, isDirty && styles.dirty)}>
              {isBusy ? "Working…" : isDirty ? "Unsaved changes" : "All changes saved"}
            </p>
          </div>
        </div>
        <div className={styles.buttons}>
          {canEditInPlace() ? (
            <Button icon="folder-open" disabled={isBusy} onClick={actions.pickAndOpen}>
              Open
            </Button>
          ) : (
            <OpenFileButton icon="folder-open" disabled={isBusy} onFile={actions.open}>
              Open
            </OpenFileButton>
          )}
          <Button icon="download" disabled={isBusy} onClick={actions.exportCopy}>
            Export a copy
          </Button>
          {vault.canSaveInPlace && (
            <Button icon="file-up" disabled={isBusy} onClick={actions.saveAs}>
              Save as…
            </Button>
          )}
          <Button icon="save" variant="primary" disabled={isBusy} onClick={actions.save}>
            Save
          </Button>
        </div>
      </div>
      {vault.isPasswordChangePending && (
        <Notice tone="warning" title="Save to finish changing the master password">
          Until you save, {vault.fileName} still opens with the old one.
        </Notice>
      )}
      {reminder && (
        <Notice
          tone="warning"
          title={reminder === "never" ? "You have no backup yet" : "Your last backup is old"}
        >
          <div className={styles.question}>
            <span>
              If you lose this file, everything in it is gone. Export a copy and keep it somewhere
              else, such as a USB key.
            </span>
            <div className={styles.buttons}>
              <Button onClick={() => setIsReminderHidden(true)}>Not now</Button>
              <Button icon="download" disabled={isBusy} onClick={actions.exportCopy}>
                Make a backup
              </Button>
            </div>
          </div>
        </Notice>
      )}
      {vault.pendingExportName && (
        <Notice tone="info" title={`Is ${vault.pendingExportName} in your downloads?`}>
          <div className={styles.question}>
            <span>
              The browser does not tell this page whether the download worked. Move the file to a
              safe place.
            </span>
            <Button icon="circle-check" onClick={actions.confirmExport}>
              The file is there
            </Button>
          </div>
        </Notice>
      )}
    </>
  );
}
