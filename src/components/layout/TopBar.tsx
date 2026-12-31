import type { ThemeControl } from "../../hooks/useTheme";
import { useTexts } from "../../i18n/LanguageProvider";
import { SHORTCUTS } from "../../hooks/useShortcuts";
import { Button, IconButton } from "../common/Button";
import { classes } from "../common/classes";
import { Icon, type IconName } from "../common/Icon";
import styles from "./TopBar.module.css";

export type Page = "passwords" | "cards" | "notes" | "health" | "trash";

export interface Tab {
  page: Page;
  label: string;
  icon: IconName;
  count?: number;
}

interface Props {
  /** Empty while the vault is locked. */
  tabs: readonly Tab[];
  page: Page;
  onPage: (page: Page) => void;
  theme: ThemeControl;
  onSettings: () => void;
  /** Null while the vault is locked. */
  onLock: (() => void) | null;
}

export function TopBar({ tabs, page, onPage, theme, onSettings, onLock }: Props) {
  const t = useTexts();
  const otherTheme = theme.theme === "dark" ? "light" : "dark";
  return (
    <header className={styles.bar}>
      <div className={styles.brand}>
        <span className={styles.logo}>
          <Icon name="shield-check" size={20} />
        </span>
        <bdi>Local Vault</bdi>
      </div>
      {tabs.length > 0 && (
        <nav className={styles.tabs} aria-label={t.nav.vault}>
          {tabs.map((tab) => (
            <button
              key={tab.page}
              type="button"
              className={classes(styles.tab, tab.page === page && styles.active)}
              aria-current={tab.page === page ? "page" : undefined}
              onClick={() => onPage(tab.page)}
            >
              <Icon name={tab.icon} />
              {tab.label}
              {tab.count !== undefined && <span className={styles.count}>{tab.count}</span>}
            </button>
          ))}
        </nav>
      )}
      <div className={styles.actions}>
        <IconButton
          icon={otherTheme === "light" ? "sun" : "moon"}
          label={otherTheme === "light" ? t.nav.lightMode : t.nav.darkMode}
          onClick={() => theme.choose(otherTheme)}
        />
        <IconButton icon="settings" label={t.nav.settings} onClick={onSettings} />
        {onLock && (
          <Button
            icon="lock"
            aria-keyshortcuts={SHORTCUTS.lock.aria}
            title={SHORTCUTS.lock.label}
            onClick={onLock}
          >
            <span className={styles.lockText}>{t.nav.lock}</span>
          </Button>
        )}
      </div>
    </header>
  );
}
