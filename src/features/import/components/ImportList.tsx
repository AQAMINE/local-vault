import { type Dispatch, type KeyboardEvent, type SetStateAction, useState } from "react";
import { Button } from "../../../components/common/Button";
import { Choice } from "../../../components/common/Choice";
import { SearchField } from "../../../components/common/SearchField";
import { useTexts } from "../../../i18n/LanguageProvider";
import { type Answer, findRows, type ImportRow, mainRows, selectRows } from "../password-import";
import styles from "./ImportList.module.css";
import { AnswerButtons } from "./AnswerButtons";
import { ImportListRow, type OpenRow } from "./ImportListRow";

const STATUSES = ["new", "choice", "different", "same"] as const;

interface Props {
  rows: readonly ImportRow[];
  selected: readonly ImportRow[];
  /** Only for rows that are selected. */
  answers: ReadonlyMap<ImportRow, Answer>;
  onSelect: Dispatch<SetStateAction<readonly ImportRow[]>>;
  onAnswer: (rows: readonly ImportRow[], answer: Answer) => void;
}

/** Every password of the file, with a box to leave it in or out. */
export function ImportList({ rows, selected, answers, onSelect, onAnswer }: Props) {
  const t = useTexts();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | ImportRow["status"]>("all");
  const [open, setOpen] = useState<OpenRow | null>(null);
  const found = findRows(rows, query).filter(({ status }) => filter === "all" || status === filter);
  const shown = new Set(found);
  const chosen = new Set(selected);
  const count = (status: ImportRow["status"]) => rows.filter((row) => row.status === status).length;
  const duplicates = mainRows(found.filter(({ replaces }) => replaces !== null));
  const allLabel = t.import.answerAll[duplicates[0]?.status === "same" ? "same" : "different"](
    duplicates.length,
  );
  const filters = STATUSES.filter((status) => count(status) > 0);

  function answerAll(answer: Answer) {
    // If the file has an account twice, the version that is selected already is the one.
    const chosenOnes = new Set(selectRows(selected, duplicates));
    onAnswer(
      answer === "skip" ? duplicates : duplicates.filter((row) => chosenOnes.has(row)),
      answer,
    );
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !open) return;
    // Closes the comparison and not the whole window.
    event.preventDefault();
    event.stopPropagation();
    setOpen(null);
  }

  return (
    <div className={styles.block} onKeyDown={onKeyDown}>
      <SearchField label={t.import.search} value={query} onChange={setQuery} />
      {filters.length > 1 && (
        <Choice
          label={t.import.filter}
          options={[
            { value: "all", label: `${t.import.filters.all} ${rows.length}` },
            ...filters.map((value) => ({
              value,
              label: `${t.import.filters[value]} ${count(value)}`,
            })),
          ]}
          value={filter}
          onChange={setFilter}
        />
      )}
      <div className={styles.bar}>
        <p role="status">{t.import.selected(selected.length, rows.length)}</p>
        {/* Both act only on the rows that are shown. */}
        <Button onClick={() => onSelect(selectRows(selected, mainRows(found)))}>
          {t.import.selectAll}
        </Button>
        <Button onClick={() => onSelect(selected.filter((row) => !shown.has(row)))}>
          {t.import.selectNone}
        </Button>
      </div>
      {duplicates.length > 1 && (
        <div className={styles.all}>
          <p>{allLabel}</p>
          <AnswerButtons label={allLabel} onAnswer={answerAll} />
        </div>
      )}
      {found.length > 0 ? (
        <ul className={styles.list} aria-label={t.import.list}>
          {found.map((row) => (
            <ImportListRow
              key={row.id}
              row={row}
              isSelected={chosen.has(row)}
              isOpen={open?.id === row.id}
              isPinned={open?.id === row.id && open.isPinned}
              answer={answers.get(row)}
              onSelect={onSelect}
              onAnswer={onAnswer}
              onOpen={setOpen}
            />
          ))}
        </ul>
      ) : (
        <p>{t.passwords.noMatch}</p>
      )}
    </div>
  );
}
