import { Button } from "../../../components/common/Button";
import { useLanguage, useTexts } from "../../../i18n/LanguageProvider";
import { findIcon, iconName } from "../icons/find-icons";
import styles from "./IconField.module.css";
import { PasswordIcon } from "./PasswordIcon";

interface Props {
  icon: string;
  title: string;
  onChoose: () => void;
}

export function IconField({ icon, title, onChoose }: Props) {
  const t = useTexts();
  const { language } = useLanguage();
  const chosen = findIcon(icon);
  return (
    <div className={styles.field}>
      <PasswordIcon icon={icon} title={title || "A"} />
      <div className={styles.text}>
        <p className={styles.label}>{t.icons.label}</p>
        <p className={styles.value}>{chosen ? iconName(chosen, language) : t.icons.firstLetter}</p>
      </div>
      <Button icon="search" onClick={onChoose}>
        {t.icons.choose}
      </Button>
    </div>
  );
}
