import { useState } from "react";
import { FormDialog } from "../../../components/common/FormDialog";
import formStyles from "../../../components/common/Form.module.css";
import { TextAreaField, TextField } from "../../../components/common/TextField";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagsField, TYPED_TAG } from "../../tags/components/TagsField";
import { addTags } from "../../tags/tags";
import type { CardDetails, CardInputErrors } from "../card.types";
import { parseCardInput } from "../card.validation";
import { formatCardNumber } from "../services/card.service";
import { CardColorScanner } from "./CardColorScanner";
import { ColorField } from "./ColorField";

/**
 * Safari compares these names with its own list to find the fields of a card,
 * also when it scans one. The labels are not enough, because they are translated.
 */
const NAMES = {
  number: "ccnumber",
  holder: "nameoncard",
  month: "expiration-month",
  year: "expiration-year",
};

interface Props {
  /** Null when adding a new card. */
  record: CreditCardRecord | null;
  knownTags: readonly string[];
  onSubmit: (details: CardDetails) => void;
  onCancel: () => void;
}

export function CardForm({ record, knownTags, onSubmit, onCancel }: Props) {
  const t = useTexts();
  const [errors, setErrors] = useState<CardInputErrors>({});
  const [tags, setTags] = useState<readonly string[]>(record?.tags ?? []);

  const [color, setColor] = useState(record?.color ?? "");
  const [isScanning, setIsScanning] = useState(false);
  /** Only a new card can be filled in by the browser. */
  const autoComplete = (kind: string) => (record ? "off" : kind);

  function submit(fields: FormData) {
    const read = (name: string) => String(fields.get(name) ?? "");
    const result = parseCardInput({
      holderName: read(NAMES.holder),
      cardNumber: read(NAMES.number),
      expiryMonth: read(NAMES.month),
      expiryYear: read(NAMES.year),
      color,
      notes: read("notes"),
      tags: addTags(tags, read(TYPED_TAG), knownTags),
    });
    if ("errors" in result) {
      setErrors(result.errors);
    } else {
      setErrors({});
      onSubmit(result.details);
    }
  }

  return (
    <>
      <FormDialog
        title={record ? t.cards.edit : t.cards.add}
        icon="credit-card"
        description={t.cards.warning}
        submitLabel={record ? t.common.apply : t.common.add}
        protectsTyping
        onSubmit={submit}
        onClose={onCancel}
      >
        <TextField
          name={NAMES.number}
          autoComplete={autoComplete("cc-number")}
          label={t.cards.number}
          icon="credit-card"
          inputMode="numeric"
          isSecret
          data-autofocus
          defaultValue={record ? formatCardNumber(record.cardNumber) : ""}
          error={errors.cardNumber}
        />
        <TextField
          name={NAMES.holder}
          autoComplete={autoComplete("cc-name")}
          label={t.cards.holder}
          icon="user-round"
          defaultValue={record?.holderName}
          error={errors.holderName}
        />
        <div className={formStyles.row}>
          <TextField
            name={NAMES.month}
            autoComplete={autoComplete("cc-exp-month")}
            label={t.cards.month}
            inputMode="numeric"
            placeholder={t.cards.monthHint}
            defaultValue={record?.expiryMonth}
            error={errors.expiryMonth}
          />
          <TextField
            name={NAMES.year}
            autoComplete={autoComplete("cc-exp-year")}
            label={t.cards.year}
            inputMode="numeric"
            placeholder={t.cards.yearHint}
            defaultValue={record?.expiryYear}
            error={errors.expiryYear}
          />
        </div>
        <ColorField
          label={t.cards.color}
          noneLabel={t.cards.drawing}
          color={color}
          onChange={setColor}
          onScan={() => setIsScanning(true)}
        />
        <TextAreaField
          name="notes"
          label={t.common.notes}
          defaultValue={record?.notes}
          error={errors.notes}
        />
        <TagsField tags={tags} known={knownTags} onChange={setTags} />
      </FormDialog>
      {isScanning && (
        <CardColorScanner
          onPick={(picked) => {
            setColor(picked);
            setIsScanning(false);
          }}
          onClose={() => setIsScanning(false)}
        />
      )}
    </>
  );
}
