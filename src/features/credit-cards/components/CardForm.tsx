import { type FormEvent, useState } from "react";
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

/** The browser holds the typed values, so they never enter React state. */
export function CardForm({ record, onSubmit, onCancel }: Props) {
  const [errors, setErrors] = useState<CardInputErrors>({});
  const [isVisible, setIsVisible] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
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

  const errorFor = (field: keyof CardInput) =>
    errors[field] && (
      <span role="alert" id={`card-${field}-error`}>
        {" "}
        {errors[field]}
      </span>
    );
  const describe = (field: keyof CardInput) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `card-${field}-error` } : {};

  return (
    <form onSubmit={submit} autoComplete="off" noValidate aria-label="Card details">
      <h3>{record ? "Edit card" : "Add card"}</h3>
      <p>Never write the security code (CVV) or the PIN anywhere in the vault.</p>
      <p>
        <label>
          Name on card{" "}
          <input
            name="holderName"
            autoComplete="off"
            defaultValue={record?.holderName}
            {...describe("holderName")}
          />
        </label>
        {errorFor("holderName")}
      </p>
      <p>
        <label>
          Card number{" "}
          <input
            name="cardNumber"
            type={isVisible ? "text" : "password"}
            inputMode="numeric"
            autoComplete="off"
            defaultValue={record ? formatCardNumber(record.cardNumber) : ""}
            {...describe("cardNumber")}
          />
        </label>{" "}
        <button type="button" onClick={() => setIsVisible(!isVisible)}>
          {isVisible ? "Hide" : "Show"}
        </button>
        {errorFor("cardNumber")}
      </p>
      <p>
        <label>
          Expiry month{" "}
          <input
            name="expiryMonth"
            inputMode="numeric"
            size={2}
            autoComplete="off"
            defaultValue={record?.expiryMonth}
            {...describe("expiryMonth")}
          />
        </label>
        {errorFor("expiryMonth")}{" "}
        <label>
          Expiry year{" "}
          <input
            name="expiryYear"
            inputMode="numeric"
            size={4}
            autoComplete="off"
            defaultValue={record?.expiryYear}
            {...describe("expiryYear")}
          />
        </label>
        {errorFor("expiryYear")}
      </p>
      <p>
        <label>
          Notes{" "}
          <textarea
            name="notes"
            spellCheck={false}
            defaultValue={record?.notes}
            {...describe("notes")}
          />
        </label>
        {errorFor("notes")}
      </p>
      <button type="submit">{record ? "Apply changes" : "Add"}</button>{" "}
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}
