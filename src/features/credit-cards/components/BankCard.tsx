import { classes } from "../../../components/common/classes";
import { Icon } from "../../../components/common/Icon";
import { useTexts } from "../../../i18n/LanguageProvider";
import { isLightColor } from "../services/card.service";
import styles from "./BankCard.module.css";
import { CardArt } from "./CardArt";

interface Props {
  number: string;
  holderName: string;
  expiry: string;
  brand: string;
  /** Which drawing to use as the background, if there is no color. */
  art: number;
  color?: string;
  isExpired?: boolean;
}

/** Looks like a real payment card, in the real proportions. */
export function BankCard(props: Props) {
  const { number, holderName, expiry, brand, art, color = "", isExpired = false } = props;
  const t = useTexts();
  return (
    <div
      dir="ltr"
      className={classes(
        styles.card,
        isExpired && styles.expired,
        color !== "" && isLightColor(color) && styles.light,
      )}
    >
      <CardArt variant={art} color={color} />
      <div className={styles.top}>
        <span className={styles.brand}>{brand}</span>
        <Icon name="nfc" size={24} />
      </div>
      <svg className={styles.chip} viewBox="0 0 44 34" aria-hidden="true">
        <rect x="0.5" y="0.5" width="43" height="33" rx="7" fill="#e9c876" stroke="#a9853a" />
        <path
          d="M0.5 12H15M0.5 22H15M29 12H43.5M29 22H43.5M15 0.5V33.5M29 0.5V33.5M15 17H29"
          fill="none"
          stroke="#a9853a"
        />
      </svg>
      {isExpired && <span className={styles.badge}>{t.cards.expired}</span>}
      <div className={styles.plate}>
        <code className={styles.number}>{number}</code>
        <span className={styles.holder}>{holderName}</span>
        <span className={styles.expiry}>{expiry}</span>
      </div>
    </div>
  );
}
