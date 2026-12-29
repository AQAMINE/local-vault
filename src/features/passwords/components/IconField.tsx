import { Button } from "../../../components/common/Button";
import { findIcon } from "../icons/find-icons";
import styles from "./IconField.module.css";
import { PasswordIcon } from "./PasswordIcon";

interface Props {
  icon: string;
  title: string;
  onChoose: () => void;
}

export function IconField({ icon, title, onChoose }: Props) {
  return (
    <div className={styles.field}>
      <PasswordIcon icon={icon} title={title || "A"} />
      <div className={styles.text}>
        <p className={styles.label}>Icon</p>
        <p className={styles.value}>{findIcon(icon)?.label ?? "First letter of the title"}</p>
      </div>
      <Button icon="search" onClick={onChoose}>
        Choose icon
      </Button>
    </div>
  );
}
