import { useState } from "react";
import { Button } from "../../../components/common/Button";
import { Choice } from "../../../components/common/Choice";
import { useTexts } from "../../../i18n/LanguageProvider";
import { GENERATED_LENGTHS, generatePassword } from "../services/password-generator";
import styles from "./PasswordGenerator.module.css";

/** The new password goes straight to the field and never enters React state. */
export function PasswordGenerator({ onGenerate }: { onGenerate: (password: string) => void }) {
  const t = useTexts();
  const [length, setLength] = useState<number>(20);
  const [hasSymbols, setHasSymbols] = useState(true);
  const [message, setMessage] = useState("");

  function generate() {
    onGenerate(generatePassword(length, hasSymbols));
    setMessage(t.passwords.generated(length));
  }

  return (
    <div role="group" aria-label={t.passwords.generator} className={styles.generator}>
      <div className={styles.options}>
        <Choice
          label={t.passwords.length}
          options={GENERATED_LENGTHS.map((value) => ({ value, label: String(value) }))}
          value={length}
          onChange={setLength}
        />
        <label className={styles.symbols}>
          <input
            type="checkbox"
            checked={hasSymbols}
            onChange={(event) => setHasSymbols(event.target.checked)}
          />
          {t.passwords.symbols}
        </label>
      </div>
      <Button icon="dices" onClick={generate}>
        {t.passwords.generate}
      </Button>
      <p role="status" className={styles.message}>
        {message}
      </p>
    </div>
  );
}
