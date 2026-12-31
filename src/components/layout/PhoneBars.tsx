import type { VaultSnapshot } from "../../core/vault/vault-manager";
import type { VaultActions } from "../../hooks/useVaultActions";
import { useTexts } from "../../i18n/LanguageProvider";
import { Button, IconButton } from "../common/Button";
import { classes } from "../common/classes";
import { Icon } from "../common/Icon";
import styles from "./PhoneBars.module.css";
import type { Page, Tab } from "./TopBar";

interface HeaderProps {
  vault: VaultSnapshot;
  onLock: () => void;
  onMenu: () => void;
}

/** One line at the top: which vault is open, and whether it is saved. */
export function PhoneHeader({ vault, onLock, onMenu }: HeaderProps) {
  const t = useTexts();
  const { isBusy, isDirty } = vault;
  return (
    <header role="toolbar" aria-label={t.toolbar.label} className={styles.header}>
      <span className={styles.logo}>
        <Icon name="shield-check" size={20} />
      </span>
      <div className={styles.file}>
        <p className={styles.name}>
          <bdi>{vault.fileName}</bdi>
        </p>
        <p className={classes(styles.state, isDirty && styles.dirty)}>
          {isBusy ? t.common.working : isDirty ? t.toolbar.unsaved : t.toolbar.saved}
        </p>
      </div>
      <IconButton icon="lock" label={t.nav.lock} onClick={onLock} />
      <IconButton icon="menu" label={t.nav.menu} onClick={onMenu} />
    </header>
  );
}

interface DockProps {
  vault: VaultSnapshot;
  actions: VaultActions;
  tabs: readonly Tab[];
  page: Page;
  onPage: (page: Page) => void;
  /** Leaves room for the round button of the page. */
  hasAddButton: boolean;
}

/** Everything that is used often, at the bottom, where the thumb is. */
export function PhoneDock({ vault, actions, tabs, page, onPage, hasAddButton }: DockProps) {
  const t = useTexts();
  const { isBusy, isDirty, pendingExportName } = vault;

  function open(next: Page) {
    onPage(next);
    window.scrollTo(0, 0);
  }

  return (
    <div className={styles.dock}>
      {pendingExportName ? (
        <div className={classes(styles.task, styles.question, hasAddButton && styles.beside)}>
          <p>
            <strong>{t.toolbar.exportTitle(pendingExportName)}</strong> {t.toolbar.exportText}
          </p>
          <Button variant="primary" icon="circle-check" onClick={actions.confirmExport}>
            {t.toolbar.exportConfirm}
          </Button>
        </div>
      ) : (
        isDirty && (
          <div className={classes(styles.task, hasAddButton && styles.beside)}>
            <Button variant="primary" icon="save" disabled={isBusy} onClick={actions.save}>
              {t.toolbar.save}
            </Button>
          </div>
        )
      )}
      <nav className={styles.tabs} aria-label={t.nav.vault}>
        {tabs.map((tab) => (
          <button
            key={tab.page}
            type="button"
            className={classes(styles.tab, tab.page === page && styles.active)}
            aria-current={tab.page === page ? "page" : undefined}
            onClick={() => open(tab.page)}
          >
            <span className={styles.icon}>
              <Icon name={tab.icon} size={22} />
            </span>
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
