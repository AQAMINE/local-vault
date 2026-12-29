import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { Modal } from "../../../components/common/Modal";
import { Notice } from "../../../components/common/Notice";
import { OpenFileButton } from "../../../components/vault/OpenFileButton";
import type { PasswordRecord, VaultPayload } from "../../../core/vault/vault.types";
import { addPasswords } from "../../passwords/services/password.service";
import { type ImportPreview, MAX_CSV_BYTES, readPasswordCsv } from "../password-import";
import styles from "./ImportDialog.module.css";

interface Props {
  records: readonly PasswordRecord[];
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onClose: () => void;
}

const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`;

export function ImportDialog({ records, onChange, onClose }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [imported, setImported] = useState<number | null>(null);

  async function read(file: File) {
    setPreview(null);
    setError(null);
    if (file.size > MAX_CSV_BYTES) {
      setError("This file is too large.");
      return;
    }
    try {
      const result = readPasswordCsv(await file.text(), records);
      if (typeof result === "string") {
        setError(result);
      } else {
        setFileName(file.name);
        setPreview(result);
      }
    } catch {
      setError("This file could not be read.");
    }
  }

  function add({ inputs }: ImportPreview) {
    if (onChange(addPasswords(inputs))) setImported(inputs.length);
    else setError("The passwords could not be added. Nothing was changed.");
  }

  if (imported !== null) {
    return (
      <Modal title="Passwords imported" icon="circle-check" onClose={onClose}>
        <div className={styles.content}>
          <Notice tone="success">
            {count(imported, "password was", "passwords were")} added. Press Save to put them in your
            vault file.
          </Notice>
          <Notice tone="warning" title={`After saving, delete ${fileName}`}>
            Anyone who opens that file can read all your passwords. Delete it, empty the trash of
            your computer, and remove it from any cloud folder.
          </Notice>
          <div className={styles.actions}>
            <Button variant="primary" data-autofocus onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Import passwords"
      icon="file-up"
      description="From a CSV file made by Chrome, Edge, Firefox or Safari. It is read on this computer only."
      onClose={onClose}
    >
      <div className={styles.content}>
        {!preview && (
          <ol className={styles.steps}>
            <li>In Chrome, open the menu, then Passwords and autofill, Google Password Manager.</li>
            <li>Open Settings there, and next to Export passwords, choose Download file.</li>
            <li>Choose that file here.</li>
          </ol>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        {preview && (
          <div role="status" className={styles.result}>
            <p className={styles.found}>
              {count(preview.inputs.length, "new password", "new passwords")} in {fileName}
            </p>
            {preview.duplicates > 0 && (
              <p>{count(preview.duplicates, "is", "are")} already there and will be left out.</p>
            )}
            {preview.skipped > 0 && (
              <p>
                {count(preview.skipped, "row has", "rows have")} no password or too much text, and
                will be left out.
              </p>
            )}
          </div>
        )}
        <div className={styles.actions}>
          <OpenFileButton
            icon="folder-open"
            variant={preview ? "plain" : "primary"}
            accept=".csv"
            label="Password file"
            onFile={(file) => void read(file)}
          >
            {preview ? "Choose another file" : "Choose file"}
          </OpenFileButton>
          {preview && preview.inputs.length > 0 && (
            <Button variant="primary" icon="circle-check" onClick={() => add(preview)}>
              Import {count(preview.inputs.length, "password", "passwords")}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
