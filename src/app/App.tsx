import { useEffect, useState } from "react";
import { Toast, useToast } from "../components/common/Toast";
import { useConfirm } from "../components/common/useConfirm";
import { type Page, TopBar } from "../components/layout/TopBar";
import { ChangePasswordDialog } from "../components/vault/ChangePasswordDialog";
import { CreateVaultDialog } from "../components/vault/CreateVaultDialog";
import { SettingsDialog } from "../components/vault/SettingsDialog";
import { StartScreen } from "../components/vault/StartScreen";
import { UnlockDialog } from "../components/vault/UnlockDialog";
import { VaultToolbar } from "../components/vault/VaultToolbar";
import { CardSection } from "../features/credit-cards/components/CardSection";
import { PasswordSection } from "../features/passwords/components/PasswordSection";
import { HealthSection } from "../features/health/components/HealthSection";
import { TrashSection } from "../features/trash/components/TrashSection";
import { useInactivityLock } from "../hooks/useInactivityLock";
import { useSecretClipboard } from "../hooks/useSecretClipboard";
import { useTheme } from "../hooks/useTheme";
import { useVault } from "../hooks/useVault";
import { useVaultActions } from "../hooks/useVaultActions";
import styles from "./App.module.css";

export function App() {
  const { vault, manager } = useVault();
  const theme = useTheme();
  const { message, notify, dismiss } = useToast();
  const [confirm, confirmDialog, cancelConfirm] = useConfirm();
  const [page, setPage] = useState<Page>("passwords");
  const [dialog, setDialog] = useState<
    "create" | "unlock" | "change-password" | "settings" | null
  >(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const isUnlocked = vault.status === "unlocked";
  const hasUnsavedWork = vault.isDirty || isEditing;
  const clipboard = useSecretClipboard(isUnlocked);

  const actions = useVaultActions({
    manager,
    notify,
    confirm,
    hasUnsavedWork,
    onNeedsPassword: () => {
      setLockNotice(null);
      setDialog("unlock");
    },
  });

  const inactivityLock = useInactivityLock(isUnlocked, async () => {
    try {
      cancelConfirm();
      await manager.lockKeepingDraft();
      dismiss();
      const reason = isEditing
        ? "Locked after inactivity. The form that was open was closed without saving its text."
        : "Locked after inactivity.";
      if (manager.getSnapshot().status === "locked") {
        setLockNotice(reason);
        setDialog("unlock");
      } else {
        setDialog(null);
        notify("info", reason);
      }
    } catch {
      notify("error", "The automatic lock failed, so the vault is still open. Save and lock it now.");
    }
  });

  // Leaving the page must not keep an unlocked vault in the browser's back/forward cache.
  useEffect(() => {
    const lockNow = () => manager.lock({ discardChanges: true });
    window.addEventListener("pagehide", lockNow);
    return () => window.removeEventListener("pagehide", lockNow);
  }, [manager]);

  useEffect(() => {
    if (!hasUnsavedWork) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedWork]);

  async function create(masterPassword: string) {
    const error = await actions.attempt(() => manager.create(masterPassword));
    if (error === null) {
      setDialog(null);
      setPage("passwords");
      notify("success", "Vault created. Press Save to put it in a file.");
    }
    return error;
  }

  async function unlock(masterPassword: string) {
    const error = await actions.attempt(() => manager.unlock(masterPassword));
    if (error === null) {
      setDialog(null);
      notify("success", "Vault unlocked.");
    }
    return error;
  }

  async function changePassword(current: string, next: string) {
    const error = await actions.attempt(() => manager.changeMasterPassword(current, next));
    if (error === null) {
      setDialog(null);
      notify("success", "Master password changed. Press Save to finish.");
    }
    return error;
  }

  /** Closing the window also stops a key derivation that is still running. */
  function closePasswordDialog() {
    manager.cancel();
    setDialog(null);
  }

  async function copy(text: string, label: string) {
    try {
      await clipboard.copy(text);
      notify("success", `${label} copied. Clearing it in ${clipboard.clearAfterSeconds} seconds.`);
    } catch {
      notify("error", "The browser did not allow copying.");
    }
  }

  const { payload } = vault;
  const section = {
    onChange: actions.change,
    onCopy: copy,
    onNotify: notify,
    onEditingChange: setIsEditing,
  };

  return (
    <div className={styles.page}>
      <TopBar
        tabs={
          payload
            ? [
                {
                  page: "passwords",
                  label: "Passwords",
                  icon: "key-round",
                  count: payload.passwords.length,
                },
                {
                  page: "cards",
                  label: "Credit cards",
                  icon: "credit-card",
                  count: payload.creditCards.length,
                },
                { page: "health", label: "Health", icon: "heart-pulse" },
                { page: "trash", label: "Trash", icon: "trash-2" },
              ]
            : []
        }
        page={page}
        onPage={setPage}
        theme={theme}
        onSettings={() => setDialog("settings")}
        onLock={isUnlocked ? actions.lock : null}
      />

      <main className={styles.content}>
        {payload ? (
          <>
            <VaultToolbar vault={vault} actions={actions} />
            {page === "passwords" && <PasswordSection records={payload.passwords} {...section} />}
            {page === "cards" && <CardSection records={payload.creditCards} {...section} />}
            {page === "health" && <HealthSection records={payload.passwords} {...section} />}
            {page === "trash" && (
              <TrashSection payload={payload} onChange={actions.change} onNotify={notify} />
            )}
          </>
        ) : (
          <StartScreen
            vault={vault}
            actions={actions}
            onCreate={() => setDialog("create")}
            onUnlock={() => {
              setLockNotice(null);
              setDialog("unlock");
            }}
          />
        )}
      </main>

      {dialog === "create" && (
        <CreateVaultDialog isBusy={vault.isBusy} onCreate={create} onClose={closePasswordDialog} />
      )}
      {dialog === "unlock" && (
        <UnlockDialog
          fileName={vault.fileName}
          isBusy={vault.isBusy}
          notice={lockNotice}
          needsNewPassword={vault.isPasswordChangePending}
          onUnlock={unlock}
          onClose={closePasswordDialog}
        />
      )}
      {dialog === "change-password" && (
        <ChangePasswordDialog
          isBusy={vault.isBusy}
          onChange={changePassword}
          onClose={closePasswordDialog}
        />
      )}
      {dialog === "settings" && (
        <SettingsDialog
          theme={theme}
          lockMinutes={inactivityLock.minutes}
          onLockMinutes={inactivityLock.setMinutes}
          clearSeconds={clipboard.clearAfterSeconds}
          onClearSeconds={clipboard.setClearAfterSeconds}
          onChangePassword={isUnlocked ? () => setDialog("change-password") : null}
          onClose={() => setDialog(null)}
        />
      )}
      {confirmDialog}
      <Toast message={message} onDismiss={dismiss} />
    </div>
  );
}
