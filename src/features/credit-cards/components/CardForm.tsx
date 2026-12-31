import { type FocusEvent, useState } from "react";
import { FormDialog } from "../../../components/common/FormDialog";
import { TextAreaField, TextField } from "../../../components/common/TextField";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import { useTexts } from "../../../i18n/LanguageProvider";
import { TagsField, TYPED_TAG } from "../../tags/components/TagsField";
import { addTags } from "../../tags/tags";
import type { CardDetails, CardInputErrors } from "../card.types";
import { parseCardInput, parseExpiry } from "../card.validation";
import { formatCardNumber, formatExpiry } from "../services/card.service";
import { CardColorScanner } from "./CardColorScanner";
import { ColorField } from "./ColorField";

/**
 * Safari compares these names with its own list to find the fields of a card,
 * also when it scans one. The labels are not enough, because they are translated.
 */
const NAMES = {
  number: "ccnumber",
  holder: "nameoncard",
  expiry: "expirationdate",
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
      expiry: read(NAMES.expiry),
      securityCode: read("securityCode"),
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

  /** Shows how a date without a slash was understood. */
  function showExpiry({ target }: FocusEvent<HTMLInputElement>) {
    const expiry = parseExpiry(target.value);
    if (expiry) {
      target.value = formatExpiry({ expiryMonth: expiry.month, expiryYear: expiry.year });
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
        <TextField
          name={NAMES.expiry}
          autoComplete={autoComplete("cc-exp")}
          label={t.cards.expiry}
          isLtr
          icon="calendar"
          inputMode="numeric"
          placeholder={t.cards.expiryHint}
          defaultValue={record ? formatExpiry(record) : ""}
          onBlur={showExpiry}
          error={errors.expiry}
        />
        <TextField
          name="securityCode"
          // Without this, a browser can take the hidden field for a password and offer to save it.
          autoComplete="cc-csc"
          label={t.cards.securityCode}
          hint={t.cards.securityCodeHint}
          icon="lock"
          inputMode="numeric"
          isSecret
          defaultValue={record?.securityCode}
          error={errors.securityCode}
        />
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
