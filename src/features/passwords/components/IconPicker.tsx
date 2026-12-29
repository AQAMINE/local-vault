import { useState } from "react";
import { classes } from "../../../components/common/classes";
import { Modal } from "../../../components/common/Modal";
import { SearchField } from "../../../components/common/SearchField";
import { searchIcons } from "../icons/find-icons";
import styles from "./IconPicker.module.css";
import { PasswordIcon } from "./PasswordIcon";

interface Props {
  /** The id of the current icon, or "" for the first letter of the title. */
  value: string;
  title: string;
  onPick: (icon: string) => void;
  onClose: () => void;
}

export function IconPicker({ value, title, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const { brands, general } = searchIcons(query);

  const groups = [
    { name: "Websites and apps", icons: brands },
    { name: "General", icons: general },
  ].filter(({ icons }) => icons.length > 0);

  return (
    <Modal title="Choose an icon" icon="search" onClose={onClose}>
      <div className={styles.picker}>
        <SearchField label="Search icons" value={query} onChange={setQuery} hasFocus />
        <div className={styles.results}>
          {query.trim() === "" && (
            <button
              type="button"
              className={classes(styles.letter, value === "" && styles.selected)}
              aria-pressed={value === ""}
              onClick={() => onPick("")}
            >
              <PasswordIcon icon="" title={title || "A"} />
              No icon, use the first letter
            </button>
          )}
          {groups.map(({ name, icons }) => (
            <section key={name} aria-label={name}>
              <h3 className={styles.heading}>{name}</h3>
              <ul className={styles.grid}>
                {icons.map(({ id, label }) => (
                  <li key={id}>
                    <button
                      type="button"
                      className={classes(styles.option, value === id && styles.selected)}
                      aria-pressed={value === id}
                      onClick={() => onPick(id)}
                    >
                      <PasswordIcon icon={id} title={label} />
                      <span className={styles.name}>{label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {groups.length === 0 && (
            <p role="status" className={styles.nothing}>
              No icon matches “{query.trim()}”. Try a general word, such as shop, mail or bank.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
