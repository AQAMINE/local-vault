import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { focusPageSearch } from "../components/common/SearchField";
import { Toast, useToast } from "../components/common/Toast";
import { useConfirm } from "../components/common/useConfirm";
import { PhoneDock, PhoneHeader } from "../components/layout/PhoneBars";
import { type Page, type Tab, TopBar } from "../components/layout/TopBar";
import { ChangePasswordDialog } from "../components/vault/ChangePasswordDialog";
import { CreateVaultDialog } from "../components/vault/CreateVaultDialog";
import { SettingsDialog } from "../components/vault/SettingsDialog";
import { StartScreen } from "../components/vault/StartScreen";
import { UnlockDialog } from "../components/vault/UnlockDialog";
import { VaultMenu } from "../components/vault/VaultMenu";
import { VaultNotices, VaultToolbar } from "../components/vault/VaultToolbar";
import { CardSection } from "../features/credit-cards/components/CardSection";
import { PasswordSection } from "../features/passwords/components/PasswordSection";
import { HealthSection } from "../features/health/components/HealthSection";
import { TrashSection } from "../features/trash/components/TrashSection";
import { NoteSection } from "../features/notes/components/NoteSection";
import { listVaultTags } from "../features/tags/tags";
import { LanguageProvider, useTexts } from "../i18n/LanguageProvider";
import { useInactivityLock } from "../hooks/useInactivityLock";
import { useIsPhone } from "../hooks/useIsPhone";
import { useSecretClipboard } from "../hooks/useSecretClipboard";
import { useShortcuts } from "../hooks/useShortcuts";
import { useTheme } from "../hooks/useTheme";
import { useVault } from "../hooks/useVault";
import { useVaultActions } from "../hooks/useVaultActions";
import styles from "./App.module.css";

export function App() {
  return (
    <LanguageProvider>
      <VaultApp />
    </LanguageProvider>
  );
}

function VaultApp() {
  const t = useTexts();
  const { vault, manager } = useVault();
  const theme = useTheme();
  const isPhone = useIsPhone();
  const { message, notify, dismiss } = useToast();
  const [confirm, confirmDialog, cancelConfirm] = useConfirm();
  const [page, setPage] = useState<Page>("passwords");
  const [dialog, setDialog] = useState<
    "create" | "unlock" | "change-password" | "settings" | "menu" | null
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
      const reason = isEditing ? t.messages.inactiveForm : t.messages.inactive;
      if (manager.getSnapshot().status === "locked") {
        setLockNotice(reason);
        setDialog("unlock");
      } else {
        setDialog(null);
        notify("info", reason);
      }
    } catch {
      notify("error", t.messages.lockFailed);
    }
  });

  useShortcuts(isUnlocked, {
    search: () => {
      if (focusPageSearch()) return;
      // The other pages have no search, so go to the passwords first.
      flushSync(() => setPage("passwords"));
      focusPageSearch();
    },
    save: () => {
      if (!vault.isBusy) void actions.save();
    },
    lock: () => void actions.lock(),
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
      notify("success", t.messages.created);
    }
    return error;
  }

  async function unlock(masterPassword: string) {
    const error = await actions.attempt(() => manager.unlock(masterPassword));
    if (error === null) {
      setDialog(null);
      notify("success", t.messages.unlocked);
    }
    return error;
  }

  async function changePassword(current: string, next: string) {
    const error = await actions.attempt(() => manager.changeMasterPassword(current, next));
    if (error === null) {
      setDialog(null);
      notify("success", t.messages.masterPasswordChanged);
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
      await clipboard.copy(text, () => notify("info", t.messages.clearWaits));
      notify("success", t.messages.copied(label, clipboard.clearAfterSeconds));
    } catch {
      notify("error", t.messages.copyFailed);
    }
  }

  const { payload } = vault;
  const section = {
    knownTags: payload ? listVaultTags(payload) : [],
    onChange: actions.change,
    onCopy: copy,
    onNotify: notify,
    onEditingChange: setIsEditing,
  };

  const tabs: readonly Tab[] = payload
    ? [
        {
          page: "passwords",
          label: t.nav.passwords,
          icon: "key-round",
          count: payload.passwords.length,
        },
        {
          page: "cards",
          label: t.nav.cards,
          icon: "credit-card",
          count: payload.creditCards.length,
        },
        {
          page: "notes",
          label: t.nav.notes,
          icon: "notebook-text",
          count: payload.secureNotes.length,
        },
        { page: "health", label: t.nav.health, icon: "heart-pulse" },
        { page: "trash", label: t.nav.trash, icon: "trash-2" },
      ]
    : [];

  return (
    <div className={styles.page}>
      {payload && isPhone ? (
        <PhoneHeader
          vault={vault}
          onLock={() => void actions.lock()}
          onMenu={() => setDialog("menu")}
        />
      ) : (
        <TopBar
          tabs={tabs}
          page={page}
          onPage={setPage}
          theme={theme}
          onSettings={() => setDialog("settings")}
          onLock={isUnlocked ? actions.lock : null}
        />
      )}

      <main className={styles.content}>
        {payload ? (
          <>
            {isPhone ? (
              <VaultNotices vault={vault} actions={actions} />
            ) : (
              <VaultToolbar vault={vault} actions={actions} />
            )}
            {page === "passwords" && <PasswordSection records={payload.passwords} {...section} />}
            {page === "cards" && <CardSection records={payload.creditCards} {...section} />}
            {page === "notes" && <NoteSection records={payload.secureNotes} {...section} />}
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

      {payload && isPhone && (
        <PhoneDock
          vault={vault}
          actions={actions}
          tabs={tabs}
          page={page}
          onPage={setPage}
          hasAddButton={Boolean(tabs.find((tab) => tab.page === page)?.count)}
        />
      )}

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
      {dialog === "menu" && (
        <VaultMenu
          vault={vault}
          actions={actions}
          onSettings={() => setDialog("settings")}
          onClose={() => setDialog(null)}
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
