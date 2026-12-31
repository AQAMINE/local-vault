import { IconButton } from "../../../components/common/Button";
import { CoverButton } from "../../../components/common/CoverButton";
import { Icon } from "../../../components/common/Icon";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { PasswordIcon } from "./PasswordIcon";
import styles from "./PasswordSection.module.css";

interface Props {
  record: PasswordRecord;
  onOpen: () => void;
  onCopy: (text: string, label: string) => void;
}

/** The short row of a phone: a tap opens the rest. */
export function PasswordRow({ record, onOpen, onCopy }: Props) {
  const t = useTexts();
  return (
    <li className={styles.row} aria-label={record.title}>
      <PasswordIcon icon={record.icon} title={record.title} />
      <div className={styles.names}>
        <h2 className={styles.name}>
          <bdi>{record.title}</bdi>
          {record.favorite && <Icon name="star" size={14} isFilled />}
        </h2>
        <p className={styles.short}>
          <bdi dir="ltr">{record.username || record.url}</bdi>
        </p>
      </div>
      <CoverButton label={t.common.open(record.title)} onClick={onOpen} />
      <IconButton
        icon="copy"
        label={t.passwords.copyPassword}
        onClick={() => onCopy(record.password, t.passwords.password)}
      />
    </li>
  );
}
