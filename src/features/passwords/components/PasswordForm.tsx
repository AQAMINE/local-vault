import { type FormEvent, useState } from "react";
import type { PasswordRecord } from "../../../core/vault/vault.types";
import type { PasswordInput, PasswordInputErrors } from "../password.types";
import { validatePasswordInput } from "../password.validation";

interface Props {
  /** Null when adding a new password. */
  record: PasswordRecord | null;
  onSubmit: (input: PasswordInput) => void;
  onCancel: () => void;
}

/** The browser holds the typed values, so they never enter React state. */
export function PasswordForm({ record, onSubmit, onCancel }: Props) {
  const [errors, setErrors] = useState<PasswordInputErrors>({});
  const [isVisible, setIsVisible] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const read = (name: keyof PasswordInput) => String(fields.get(name) ?? "");
    const input: PasswordInput = {
      title: read("title"),
      url: read("url"),
      username: read("username"),
      password: read("password"),
      notes: read("notes"),
    };
    const found = validatePasswordInput(input);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(input);
  }

  const errorFor = (field: keyof PasswordInput) =>
    errors[field] && (
      <span role="alert" id={`${field}-error`}>
        {" "}
        {errors[field]}
      </span>
    );
  const describe = (field: keyof PasswordInput) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};

  return (
    <form onSubmit={submit} autoComplete="off" noValidate aria-label="Password details">
      <h3>{record ? "Edit password" : "Add password"}</h3>
      <p>
        <label>
          Title <input name="title" defaultValue={record?.title} {...describe("title")} />
        </label>
        {errorFor("title")}
      </p>
      <p>
        <label>
          Website{" "}
          <input name="url" inputMode="url" defaultValue={record?.url} {...describe("url")} />
        </label>
        {errorFor("url")}
      </p>
      <p>
        <label>
          Username{" "}
          <input
            name="username"
            autoComplete="off"
            defaultValue={record?.username}
            {...describe("username")}
          />
        </label>
        {errorFor("username")}
      </p>
      <p>
        <label>
          Password{" "}
          <input
            name="password"
            type={isVisible ? "text" : "password"}
            autoComplete="new-password"
            spellCheck={false}
            defaultValue={record?.password}
            {...describe("password")}
          />
        </label>{" "}
        <button type="button" onClick={() => setIsVisible(!isVisible)}>
          {isVisible ? "Hide" : "Show"}
        </button>
        {errorFor("password")}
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
