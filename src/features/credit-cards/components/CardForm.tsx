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

  function submit(fields: FormData) {
    const read = (name: string) => String(fields.get(name) ?? "");
    const result = parseCardInput({
      holderName: read("holderName"),
      cardNumber: read("cardNumber"),
      expiryMonth: read("expiryMonth"),
      expiryYear: read("expiryYear"),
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
        name="cardNumber"
        label={t.cards.number}
        icon="credit-card"
        inputMode="numeric"
        isSecret
        data-autofocus
        defaultValue={record ? formatCardNumber(record.cardNumber) : ""}
        error={errors.cardNumber}
      />
      <TextField
        name="holderName"
        label={t.cards.holder}
        icon="user-round"
        defaultValue={record?.holderName}
        error={errors.holderName}
      />
      <div className={formStyles.row}>
        <TextField
          name="expiryMonth"
          label={t.cards.month}
          inputMode="numeric"
          placeholder={t.cards.monthHint}
          defaultValue={record?.expiryMonth}
          error={errors.expiryMonth}
        />
        <TextField
          name="expiryYear"
          label={t.cards.year}
          inputMode="numeric"
          placeholder={t.cards.yearHint}
          defaultValue={record?.expiryYear}
          error={errors.expiryYear}
        />
      </div>
      <TextAreaField
        name="notes"
        label={t.common.notes}
        defaultValue={record?.notes}
        error={errors.notes}
      />
      <TagsField tags={tags} known={knownTags} onChange={setTags} />
    </FormDialog>
  );
}
