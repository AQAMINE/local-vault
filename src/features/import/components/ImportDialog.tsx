import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { Modal } from "../../../components/common/Modal";
import { Notice } from "../../../components/common/Notice";
import { OpenFileButton } from "../../../components/vault/OpenFileButton";
import { MAX_RECORDS } from "../../../core/vault/vault-schema";
import type { PasswordRecord, VaultPayload } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { addPasswords } from "../../passwords/services/password.service";
import { type ImportPreview, MAX_CSV_BYTES, readPasswordCsv } from "../password-import";
import styles from "./ImportDialog.module.css";

interface Props {
  records: readonly PasswordRecord[];
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onClose: () => void;
}

export function ImportDialog({ records, onChange, onClose }: Props) {
  const t = useTexts();
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [imported, setImported] = useState<number | null>(null);

  async function read(file: File) {
    setPreview(null);
    setError(null);
    if (file.size > MAX_CSV_BYTES) {
      setError(t.import.tooLarge);
      return;
    }
    try {
      const result = readPasswordCsv(await file.text(), records);
      if (typeof result === "string") {
        setError(result === "tooMany" ? t.import.tooMany(MAX_RECORDS) : t.import[result]);
      } else {
        setFileName(file.name);
        setPreview(result);
      }
    } catch {
      setError(t.import.unreadable);
    }
  }

  function add({ inputs }: ImportPreview) {
    if (onChange(addPasswords(inputs))) setImported(inputs.length);
    else setError(t.import.failed);
  }

  if (imported !== null) {
    return (
      <Modal title={t.import.doneTitle} icon="circle-check" onClose={onClose}>
        <div className={styles.content}>
          <Notice tone="success">{t.import.done(imported)}</Notice>
          <Notice tone="warning" title={t.import.deleteTitle(fileName)}>
            {t.import.deleteText}
          </Notice>
          <div className={styles.actions}>
            <Button variant="primary" data-autofocus onClick={onClose}>
              {t.common.done}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={t.import.title}
      icon="file-up"
      description={t.import.text}
      onClose={onClose}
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
            <p className={styles.found}>{t.import.found(preview.inputs.length, fileName)}</p>
            {preview.duplicates > 0 && <p>{t.import.duplicates(preview.duplicates)}</p>}
            {preview.skipped > 0 && <p>{t.import.skipped(preview.skipped)}</p>}
          </div>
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
          {preview && preview.inputs.length > 0 && (
            <Button variant="primary" icon="circle-check" onClick={() => add(preview)}>
              {t.import.action(preview.inputs.length)}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
