import type { ThemeControl } from "../../hooks/useTheme";
import { LOCK_DELAYS_MINUTES } from "../../hooks/useInactivityLock";
import { CLEAR_DELAYS_SECONDS } from "../../hooks/useSecretClipboard";
import { useLanguage, useTexts } from "../../i18n/LanguageProvider";
import { LANGUAGE_NAMES, LANGUAGES } from "../../i18n/languages";
import { useIsPhone } from "../../hooks/useIsPhone";
import { SHORTCUTS } from "../../hooks/useShortcuts";
import { Button } from "../common/Button";
import { Choice } from "../common/Choice";
import { Modal } from "../common/Modal";
import styles from "./VaultDialogs.module.css";

interface Props {
  theme: ThemeControl;
  lockMinutes: number;
  onLockMinutes: (minutes: number) => void;
  clearSeconds: number;
  onClearSeconds: (seconds: number) => void;
  /** Null while the vault is locked. */
  onChangePassword: (() => void) | null;
  onClose: () => void;
}

export function SettingsDialog(props: Props) {
  const t = useTexts();
  const { language, choose } = useLanguage();
  const isPhone = useIsPhone();
  return (
    <Modal title={t.settings.title} icon="settings" onClose={props.onClose}>
      <div className={styles.settings}>
        <Choice
          label={t.settings.language}
          hasVisibleLabel
          options={LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
          value={language}
          onChange={choose}
        />
        <div>
          <Choice
            label={t.settings.appearance}
            hasVisibleLabel
            options={[
              { value: "auto", label: t.settings.auto, icon: "clock" },
              { value: "light", label: t.settings.light, icon: "sun" },
              { value: "dark", label: t.settings.dark, icon: "moon" },
            ]}
            value={props.theme.choice}
            onChange={props.theme.choose}
          />
          <p className={styles.hint}>{t.settings.autoHint}</p>
        </div>
        <Choice
          label={t.settings.lockDelay}
          hasVisibleLabel
          options={LOCK_DELAYS_MINUTES.map((value) => ({
            value,
            label: t.settings.minutes(value),
          }))}
          value={props.lockMinutes}
          onChange={props.onLockMinutes}
        />
        <div>
          <Choice
            label={t.settings.clearDelay}
            hasVisibleLabel
            options={CLEAR_DELAYS_SECONDS.map((value) => ({
              value,
              label: t.settings.seconds(value),
            }))}
            value={props.clearSeconds}
            onChange={props.onClearSeconds}
          />
          <p className={styles.hint}>{t.settings.storageHint}</p>
        </div>
        {props.onChangePassword && (
          <div>
            <p className={styles.label}>{t.settings.masterPassword}</p>
            <Button icon="key-round" onClick={props.onChangePassword}>
              {t.masterPassword.changeTitle}
            </Button>
          </div>
        )}
        {!isPhone && (
          <div>
            <p className={styles.label}>{t.settings.shortcuts}</p>
            <dl className={styles.shortcuts}>
              {(
                [
                  [t.settings.shortcutSearch, SHORTCUTS.search],
                  [t.settings.shortcutSave, SHORTCUTS.save],
                  [t.settings.shortcutLock, SHORTCUTS.lock],
                ] as const
              ).map(([name, { label }]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    <kbd dir="ltr">{label}</kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </Modal>
  );
}
