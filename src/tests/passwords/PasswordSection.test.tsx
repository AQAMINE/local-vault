import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { createEmptyPayload } from "../../core/vault/vault-schema";
import type { VaultPayload } from "../../core/vault/vault.types";
import { PasswordSection } from "../../features/passwords/components/PasswordSection";
import { addPassword } from "../../features/passwords/services/password.service";

const onCopy = vi.fn();
const onEditingChange = vi.fn();
const onNotify = vi.fn();
beforeEach(() => vi.clearAllMocks());

const bank = addPassword({
  title: "Bank",
  icon: "",
  url: "https://bank.example",
  username: "amina",
  password: "s3cret!",
  notes: "", tags: []
})(createEmptyPayload());

function Harness({ initial }: { initial: VaultPayload }) {
  const [payload, setPayload] = useState(initial);
  return (
    <PasswordSection
      records={payload.passwords}
      knownTags={[]}
      onChange={(change) => {
        setPayload(change);
        return true;
      }}
      onCopy={onCopy}
      onNotify={onNotify}
      onEditingChange={onEditingChange}
    />
  );
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

test("adds a password and reports the open form", () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add password");
  expect(onEditingChange).toHaveBeenLastCalledWith(true);

  type("Title", "Mail");
  type("Password", "hidden-value");
  click("Add");
  expect(screen.getByRole("listitem", { name: "Mail" })).toBeDefined();
  expect(onEditingChange).toHaveBeenLastCalledWith(false);
  expect(document.body.innerHTML).not.toContain("hidden-value");
});

test("shows errors and keeps the form open", () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add password");
  type("Website", "javascript:alert(1)");
  click("Add");
  expect(screen.getAllByRole("alert")).toHaveLength(3);
});

test("shows the password only on request", () => {
  render(<Harness initial={bank} />);
  expect(document.body.innerHTML).not.toContain("s3cret!");
  click("Show password");
  expect(screen.getByText("s3cret!")).toBeDefined();
  click("Hide password");
  expect(screen.queryByText("s3cret!")).toBeNull();
});

test("copies only when asked", () => {
  render(<Harness initial={bank} />);
  expect(onCopy).not.toHaveBeenCalled();
  click("Copy username");
  click("Copy password");
  expect(onCopy.mock.calls).toEqual([
    ["amina", "Username"],
    ["s3cret!", "Password"],
  ]);
});

test("edits, marks as favorite and deletes", () => {
  render(<Harness initial={bank} />);
  click("Edit");
  type("Title", "New bank");
  click("Apply changes");
  const item = within(screen.getByRole("listitem", { name: "New bank" }));

  fireEvent.click(item.getByRole("button", { name: "Favorite", pressed: false }));
  expect(item.getByRole("button", { name: "Favorite", pressed: true })).toBeDefined();

  click("Delete");
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(onNotify).toHaveBeenLastCalledWith("success", expect.stringContaining("trash"));
});

test("never turns a dangerous address or text into HTML", () => {
  const [record] = bank.passwords;
  const evil = { ...record!, title: "<img src=x>", icon: "", url: "javascript:alert(1)", notes: "<b>x</b>" };
  render(<Harness initial={{ ...bank, passwords: [evil] }} />);
  expect(screen.queryByRole("link")).toBeNull();
  expect(document.querySelector("img, b")).toBeNull();
});

test("asks before closing a form with typed text", async () => {
  render(<Harness initial={createEmptyPayload()} />);
  fireEvent.click(screen.getByRole("button", { name: "Add password" }));
  fireEvent.input(screen.getByLabelText("Notes"), { target: { value: "x" } });
  click("Cancel");
  fireEvent.click(await screen.findByRole("button", { name: "Discard" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(onEditingChange).toHaveBeenLastCalledWith(false);
});

test("fills in a random password without showing it", () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add password");
  click("32");
  click("Generate");
  const input = screen.getByLabelText<HTMLInputElement>("Password");
  expect(input.value).toHaveLength(32);
  expect(input.type).toBe("password");
  const first = input.value;
  click("Generate");
  expect(input.value).not.toBe(first);

  type("Title", "Mail");
  const generated = input.value;
  click("Add");
  click("Copy password");
  expect(onCopy).toHaveBeenLastCalledWith(generated, "Password");
});

test("picks an icon with the search, and shows it in the list", () => {
  render(<Harness initial={bank} />);
  expect(document.querySelector("[data-icon]")).toBeNull();
  click("Edit");
  click("Choose icon");
  type("Search icons", "git code");
  expect(screen.queryByRole("button", { name: "Netflix" })).toBeNull();
  click("GitHub");
  expect(screen.queryByLabelText("Search icons")).toBeNull();
  click("Apply changes");
  expect(document.querySelector('li [data-icon="github"]')).not.toBeNull();

  click("Edit");
  click("Choose icon");
  click("No icon, use the first letter");
  click("Apply changes");
  expect(document.querySelector("[data-icon]")).toBeNull();
});

test("shows the first letter for an icon that this version does not have", () => {
  const [record] = bank.passwords;
  render(<Harness initial={{ ...bank, passwords: [{ ...record!, icon: "from-the-future" }] }} />);
  expect(screen.getByText("B")).toBeDefined();
});

test("shows an old password only on request, and can use it again", () => {
  render(<Harness initial={bank} />);
  click("Edit");
  type("Password", "changed!");
  click("Apply changes");
  expect(document.body.innerHTML).not.toMatch(/s3cret!|changed!/);
  fireEvent.click(screen.getByText("Old passwords (1)"));
  click("Show old password");
  expect(screen.getByText("s3cret!")).toBeDefined();
  click("Use this password again");
  click("Copy password");
  expect(onCopy).toHaveBeenLastCalledWith("s3cret!", "Password");
});
