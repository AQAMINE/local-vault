import type { ThemeControl } from "../../hooks/useTheme";
import { LOCK_DELAYS_MINUTES } from "../../hooks/useInactivityLock";
import { CLEAR_DELAYS_SECONDS } from "../../hooks/useSecretClipboard";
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
  return (
    <Modal title="Settings" icon="settings" onClose={props.onClose}>
      <div className={styles.settings}>
        <div>
          <Choice
            label="Appearance"
            hasVisibleLabel
            options={[
              { value: "auto", label: "Auto", icon: "clock" },
              { value: "light", label: "Light", icon: "sun" },
              { value: "dark", label: "Dark", icon: "moon" },
            ]}
            value={props.theme.choice}
            onChange={props.theme.choose}
          />
          <p className={styles.hint}>Auto is dark from 19:00 to 07:00, by your computer’s clock.</p>
        </div>
        <Choice
          label="Lock when inactive for"
          hasVisibleLabel
          options={LOCK_DELAYS_MINUTES.map((value) => ({ value, label: `${value} min` }))}
          value={props.lockMinutes}
          onChange={props.onLockMinutes}
        />
        <div>
          <Choice
            label="Clear copied secrets after"
            hasVisibleLabel
            options={CLEAR_DELAYS_SECONDS.map((value) => ({ value, label: `${value} sec` }))}
            value={props.clearSeconds}
            onChange={props.onClearSeconds}
          />
          <p className={styles.hint}>
            Only a light or dark choice is remembered. The two delays reset when you close the page.
          </p>
        </div>
        {props.onChangePassword && (
          <div>
            <p className={styles.label}>Master password</p>
            <Button icon="key-round" onClick={props.onChangePassword}>
              Change master password
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
