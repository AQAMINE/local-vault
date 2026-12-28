import { useState } from "react";
import { FormDialog } from "../../../components/common/FormDialog";
import formStyles from "../../../components/common/Form.module.css";
import { TextAreaField, TextField } from "../../../components/common/TextField";
import type { CreditCardRecord } from "../../../core/vault/vault.types";
import type { CardDetails, CardInput, CardInputErrors } from "../card.types";
import { parseCardInput } from "../card.validation";
import { formatCardNumber } from "../services/card.service";

interface Props {
  /** Null when adding a new card. */
  record: CreditCardRecord | null;
  onSubmit: (details: CardDetails) => void;
  onCancel: () => void;
}

export function CardForm({ record, onSubmit, onCancel }: Props) {
  const [errors, setErrors] = useState<CardInputErrors>({});

  function submit(fields: FormData) {
    const read = (name: keyof CardInput) => String(fields.get(name) ?? "");
    const result = parseCardInput({
      holderName: read("holderName"),
      cardNumber: read("cardNumber"),
      expiryMonth: read("expiryMonth"),
      expiryYear: read("expiryYear"),
      notes: read("notes"),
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
      title={record ? "Edit card" : "Add card"}
      icon="credit-card"
      description="Never write the security code (CVV) or the PIN anywhere in the vault."
      submitLabel={record ? "Apply changes" : "Add"}
      protectsTyping
      onSubmit={submit}
      onClose={onCancel}
    >
      <TextField
        name="cardNumber"
        label="Card number"
        icon="credit-card"
        inputMode="numeric"
        isSecret
        data-autofocus
        defaultValue={record ? formatCardNumber(record.cardNumber) : ""}
        error={errors.cardNumber}
      />
      <TextField
        name="holderName"
        label="Name on card"
        icon="user-round"
        defaultValue={record?.holderName}
        error={errors.holderName}
      />
      <div className={formStyles.row}>
        <TextField
          name="expiryMonth"
          label="Expiry month"
          inputMode="numeric"
          placeholder="MM"
          defaultValue={record?.expiryMonth}
          error={errors.expiryMonth}
        />
        <TextField
          name="expiryYear"
          label="Expiry year"
          inputMode="numeric"
          placeholder="YYYY"
          defaultValue={record?.expiryYear}
          error={errors.expiryYear}
        />
      </div>
      <TextAreaField
        name="notes"
        label="Notes"
        defaultValue={record?.notes}
        error={errors.notes}
      />
    </FormDialog>
  );
}
