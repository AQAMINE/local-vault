import { type SetStateAction, useCallback, useState } from "react";
import { Button } from "../../../components/common/Button";
import { Modal } from "../../../components/common/Modal";
import { Notice } from "../../../components/common/Notice";
import { useConfirm } from "../../../components/common/useConfirm";
import { OpenFileButton } from "../../../components/vault/OpenFileButton";
import { MAX_RECORDS } from "../../../core/vault/vault-schema";
import type { PasswordRecord, VaultPayload } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import {
  type Answer,
  applyImport,
  type ImportPreview,
  type ImportRow,
  MAX_CSV_BYTES,
  planImport,
  readPasswordCsv,
  selectRows,
} from "../password-import";
import { DuplicateQuestion } from "./DuplicateQuestion";
import { ImportList } from "./ImportList";
import styles from "./ImportDialog.module.css";

interface Props {
  records: readonly PasswordRecord[];
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onClose: () => void;
}

/** Stops at a wrong encoding, which would change letters inside the passwords. */
const decode = (bytes: ArrayBuffer) => new TextDecoder("utf-8", { fatal: true }).decode(bytes);

function withAnswer(
  answers: ReadonlyMap<ImportRow, Answer>,
  rows: readonly ImportRow[],
  answer: Answer,
): ReadonlyMap<ImportRow, Answer> {
  const result = new Map(answers);
  for (const row of rows) {
    // A row that is left out is simply not selected, and gets a new question if it is again.
    if (answer === "skip") result.delete(row);
    else result.set(row, answer);
  }
  return result;
}

export function ImportDialog({ records, onChange, onClose }: Props) {
  const t = useTexts();
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [selected, setSelected] = useState<readonly ImportRow[]>([]);
  const [hasChosen, setHasChosen] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const [answers, setAnswers] = useState<ReadonlyMap<ImportRow, Answer>>(new Map());
  /** The questions are shown and not the list. */
  const [isAsking, setIsAsking] = useState(false);
  const [imported, setImported] = useState<{ added: number; replaced: number } | null>(null);

  async function read(file: File) {
    setPreview(null);
    setError(null);
    if (file.size > MAX_CSV_BYTES) {
      setError(t.import.tooLarge);
      return;
    }
    try {
      const result = readPasswordCsv(decode(await file.arrayBuffer()), records);
      if (typeof result === "string") {
        setError(result === "tooMany" ? t.import.tooMany(MAX_RECORDS) : t.import[result]);
      } else {
        setFileName(file.name);
        setPreview(result);
        setSelected(
          selectRows(
            [],
            result.rows.filter(({ status }) => status !== "same"),
          ),
        );
        setAnswers(new Map());
        setHasChosen(false);
      }
    } catch {
      setError(t.import.unreadable);
    }
  }

  const select = useCallback((change: SetStateAction<readonly ImportRow[]>) => {
    setHasChosen(true);
    setSelected(change);
  }, []);

  /** The answer on a row also selects it, or leaves it out. */
  const answerRows = useCallback((rows: readonly ImportRow[], answer: Answer) => {
    setHasChosen(true);
    setSelected((before) =>
      answer === "skip"
        ? before.filter((row) => !rows.includes(row))
        : [...before.filter((row) => !rows.includes(row)), ...rows],
    );
    setAnswers((before) => withAnswer(before, rows, answer));
  }, []);

  const duplicates = selected
    .filter(({ replaces }) => replaces !== null)
    .sort((a, b) => a.id - b.id);

  /** Nothing changes before every selected duplicate has an answer. */
  function add(given: ReadonlyMap<ImportRow, Answer>) {
    setAnswers(given);
    if (duplicates.some((row) => !given.has(row))) {
      setIsAsking(true);
      return;
    }
    setIsAsking(false);
    const plan = planImport(selected, given);
    const result = { added: plan.added.length, replaced: plan.replaced.length };
    if (records.length + result.added > MAX_RECORDS) setError(t.import.noRoom(MAX_RECORDS));
    else if (result.added + result.replaced > 0 && !onChange(applyImport(plan))) {
      setError(t.import.failed);
    } else setImported(result);
  }

  /** Going through a long list takes time, so a wrong key must not throw it away. */
  async function close() {
    const canClose =
      !hasChosen ||
      (await confirm({
        title: t.common.discardTitle,
        text: t.common.discardText,
        action: t.common.discard,
      }));
    if (canClose) onClose();
  }

  function startAgain() {
    setImported(null);
    setError(null);
    setPreview(null);
    setSelected([]);
  }

  if (imported !== null) {
    return (
      <Modal key="done" title={t.import.doneTitle} icon="circle-check" onClose={onClose}>
        <div className={styles.content}>
          {imported.added + imported.replaced === 0 && (
            <Notice tone="success">{t.import.nothing}</Notice>
          )}
          {imported.added > 0 && <Notice tone="success">{t.import.done(imported.added)}</Notice>}
          {imported.replaced > 0 && (
            <Notice tone="success">{t.import.replaced(imported.replaced)}</Notice>
          )}
          <Notice tone="warning" title={t.import.deleteTitle(fileName)}>
            {t.import.deleteText}
          </Notice>
          <div className={styles.actions}>
            <Button icon="file-up" onClick={startAgain}>
              {t.import.again}
            </Button>
            <Button variant="primary" data-autofocus onClick={onClose}>
              {t.common.done}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  if (isAsking) {
    const waiting = duplicates.filter((row) => !answers.has(row));
    return (
      <DuplicateQuestion
        key={waiting[0]?.id}
        waiting={waiting}
        total={duplicates.length}
        onAnswer={(rows, answer) =>
          add(new Map([...answers, ...rows.map((row) => [row, answer] as const)]))
        }
        onBack={() => {
          setIsAsking(false);
          answerRows(
            duplicates.filter((row) => answers.get(row) === "skip"),
            "skip",
          );
        }}
      />
    );
  }

  const count = (...statuses: ImportRow["status"][]) =>
    preview?.rows.filter(({ status }) => statuses.includes(status)).length ?? 0;

  return (
    <>
      <Modal
        key="list"
        title={t.import.title}
        icon="file-up"
        description={preview ? undefined : t.import.text}
        isWide={preview !== null}
        onClose={() => void close()}
      >
        <div className={styles.content}>
          {!preview && (
            <ol className={styles.steps}>
              {t.import.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          {preview && (
            <div role="status" className={styles.result}>
              <p className={styles.found}>{t.import.found(count("new", "choice"), fileName)}</p>
              {preview.duplicates > 0 && <p>{t.import.duplicates(preview.duplicates)}</p>}
              {preview.skipped > 0 && <p>{t.import.skipped(preview.skipped)}</p>}
            </div>
          )}
          {preview && preview.rows.length > 0 && (
            <ImportList
              rows={preview.rows}
              selected={selected}
              answers={answers}
              onSelect={select}
              onAnswer={answerRows}
            />
          )}
          <div className={styles.actions}>
            <OpenFileButton
              icon="folder-open"
              variant={preview ? "plain" : "primary"}
              accept=".csv"
              label={t.import.file}
              onFile={(file) => void read(file)}
            >
              {preview ? t.import.chooseOther : t.import.choose}
            </OpenFileButton>
            {preview && preview.rows.length > 0 && (
              <Button
                variant="primary"
                icon="circle-check"
                disabled={selected.length === 0}
                onClick={() => add(answers)}
              >
                {t.import.action(selected.length)}
              </Button>
            )}
          </div>
        </div>
      </Modal>
      {confirmDialog}
    </>
  );
}
