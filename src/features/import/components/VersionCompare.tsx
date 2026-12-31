import { useLayoutEffect, useRef } from "react";
import { classes } from "../../../components/common/classes";
import { useTexts } from "../../../i18n/LanguageProvider";
import type { ImportRow, OtherVersion } from "../password-import";
import styles from "./VersionCompare.module.css";

const GAP = 6;

interface Props {
  row: ImportRow;
  /** Follows the button of the row, so nothing is shown before somebody asks for it. */
  isVisible: boolean;
  isPinned: boolean;
}

/** The version of the file next to the ones of the vault, under or above its row. */
export function VersionCompare({ row, isVisible, isPinned }: Props) {
  const t = useTexts();
  const card = useRef<HTMLDivElement>(null);
  const { status } = row;

  useLayoutEffect(() => {
    const element = card.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;
    // In front of everything, so that the edge of the list does not cut it off.
    element.showPopover?.();
    const place = () => {
      const line = parent.getBoundingClientRect();
      const { height, width } = element.getBoundingClientRect();
      const isBelow = line.bottom + GAP + height <= window.innerHeight || line.top < height + GAP;
      element.style.top = `${isBelow ? line.bottom + GAP : line.top - GAP - height}px`;
      element.style.left = `${Math.max(GAP, line.left + (line.width - width) / 2)}px`;
    };
    place();
    // Follows its row. Scrolling does not bubble, so listen while it goes down.
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <div ref={card} popover="manual" className={classes(styles.card, isPinned && styles.pinned)}>
      {status !== "new" && <p className={styles.explain}>{t.import.explain[status]}</p>}
      <Versions row={row} isVisible={isVisible} />
    </div>
  );
}

export function Versions({ row, isVisible }: Pick<Props, "row" | "isVisible">) {
  const t = useTexts();
  return (
    <div className={styles.versions}>
      <Version label={t.import.inFile} entry={row.input} isVisible={isVisible} />
      {row.others.map(({ source, entry, changedAt }, index) => (
        <Version
          key={index}
          label={source === "vault" ? t.import.inVault : t.import.otherInFile}
          entry={entry}
          changedAt={changedAt}
          isVisible={isVisible}
        />
      ))}
    </div>
  );
}

interface VersionProps {
  label: string;
  entry: OtherVersion["entry"];
  changedAt?: string | null;
  isVisible: boolean;
}

function Version({ label, entry, changedAt = null, isVisible }: VersionProps) {
  const t = useTexts();
  return (
    <div className={styles.version}>
      <p className={styles.label}>{label}</p>
      <p className={styles.title}>
        <bdi>{entry.title}</bdi>
      </p>
      {entry.username && <bdi dir="ltr">{entry.username}</bdi>}
      {entry.url && <bdi dir="ltr">{new URL(entry.url).host}</bdi>}
      <code className={styles.password}>
        <bdi dir="ltr">{isVisible ? entry.password : "••••••••"}</bdi>
      </code>
      {changedAt && <p>{t.import.changedAt(new Date(changedAt).toLocaleDateString(t.locale))}</p>}
    </div>
  );
}
