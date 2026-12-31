import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { createEmptyPayload } from "../../core/vault/vault-schema";
import type { VaultPayload } from "../../core/vault/vault.types";
import { CardSection } from "../../features/credit-cards/components/CardSection";
import { addCard } from "../../features/credit-cards/services/card.service";

const onCopy = vi.fn();
const onEditingChange = vi.fn();
const onNotify = vi.fn();
beforeEach(() => vi.clearAllMocks());

const oneCard = addCard({
  holderName: "Amina",
  cardNumber: "4111111111111111",
  expiryMonth: 1,
  expiryYear: 2020,
  securityCode: "",
  color: "",
  notes: "",
  tags: [],
})(createEmptyPayload());

function Harness({ initial }: { initial: VaultPayload }) {
  const [payload, setPayload] = useState(initial);
  return (
    <CardSection
      records={payload.creditCards}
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

test("adds a card after fixing the errors", () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add card");
  expect(onEditingChange).toHaveBeenLastCalledWith(true);
  click("Add");
  expect(screen.getAllByRole("alert")).toHaveLength(3);

  type("Name on card", "Karim");
  type("Card number", "3782 822463 10005");
  type("Expiration date", "0531");
  fireEvent.blur(screen.getByLabelText("Expiration date"));
  expect(screen.getByLabelText<HTMLInputElement>("Expiration date").value).toBe("05/2031");
  click("Add");
  expect(screen.getByRole("listitem", { name: "Karim, ending in 0005" })).toBeDefined();
  expect(screen.getByText(/05\/2031/)).toBeDefined();
  expect(onEditingChange).toHaveBeenLastCalledWith(false);
});

test("masks the number until asked, and marks an expired card", () => {
  render(<Harness initial={oneCard} />);
  expect(screen.getByText("•••• •••• •••• 1111")).toBeDefined();
  expect(document.body.innerHTML).not.toMatch(/4111 ?1111/);
  expect(screen.getByText("Expired")).toBeDefined();
  click("Show card number");
  expect(screen.getByText("4111 1111 1111 1111")).toBeDefined();
  click("Hide card number");
  expect(document.body.innerHTML).not.toMatch(/4111 ?1111/);
});

test("copies the plain digits only when asked", () => {
  render(<Harness initial={oneCard} />);
  expect(onCopy).not.toHaveBeenCalled();
  click("Copy card number");
  expect(onCopy.mock.calls).toEqual([["4111111111111111", "Card number"]]);
});

test("edits, and deletes", () => {
  render(<Harness initial={oneCard} />);
  click("Edit");
  type("Name on card", "Amina B");
  click("Apply changes");
  expect(screen.getByRole("listitem", { name: "Amina B, ending in 1111" })).toBeDefined();

  click("Delete");
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(onNotify).toHaveBeenLastCalledWith("success", expect.stringContaining("trash"));
});

test("has no field for a PIN", () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add card");
  expect(screen.queryByLabelText(/\bpin\b/i)).toBeNull();
});

test("the security code is optional, hidden, and copied only when asked", () => {
  render(<Harness initial={oneCard} />);
  expect(screen.queryByText("CVV")).toBeNull();
  click("Edit");
  expect(screen.getByLabelText("Security code (CVV)")).toMatchObject({
    type: "password",
    autocomplete: "cc-csc",
  });
  type("Security code (CVV)", "12");
  click("Apply changes");
  expect(screen.getByRole("alert").textContent).toContain("3 or 4 digits");
  type("Security code (CVV)", "739");
  click("Apply changes");
  expect(document.body.innerHTML).not.toContain("739");
  click("Show card number");
  expect(document.body.innerHTML).not.toContain("739");
  click("Show security code");
  expect(screen.getByText("739")).toBeDefined();
  click("Copy security code");
  expect(onCopy.mock.calls).toEqual([["739", "CVV"]]);
});

test("asks before closing a form with typed text", async () => {
  render(<Harness initial={createEmptyPayload()} />);
  fireEvent.click(screen.getByRole("button", { name: "Add card" }));
  fireEvent.input(screen.getByLabelText("Notes"), { target: { value: "x" } });
  click("Cancel");
  fireEvent.click(await screen.findByRole("button", { name: "Discard" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(onEditingChange).toHaveBeenLastCalledWith(false);
});

test("marks the fields of a new card, so that the browser can fill in all of them", () => {
  render(<Harness initial={oneCard} />);
  const marks = () =>
    ["Card number", "Name on card", "Expiration date"].map((label) => {
      const input = screen.getByLabelText<HTMLInputElement>(label);
      return [input.name, input.autocomplete];
    });
  click("Add card");
  expect(marks()).toEqual([
    ["ccnumber", "cc-number"],
    ["nameoncard", "cc-name"],
    ["expirationdate", "cc-exp"],
  ]);
  click("Cancel");
  click("Edit");
  expect(marks().map(([, autocomplete]) => autocomplete)).toEqual(["off", "off", "off"]);
});

test("changes the color of a card, and back", () => {
  render(<Harness initial={oneCard} />);
  const hasColor = (color: string) =>
    screen.getByRole("listitem").querySelector(`rect[fill="${color}"]`) !== null;
  click("Edit");
  click("Blue");
  click("Apply changes");
  expect(hasColor("#1f56c5")).toBe(true);

  click("Edit");
  expect(screen.getByRole("button", { name: "Blue" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.input(screen.getByLabelText("Other color"), { target: { value: "#12ab34" } });
  click("Apply changes");
  expect(hasColor("#12ab34")).toBe(true);

  click("Edit");
  click("Drawing");
  click("Apply changes");
  expect(hasColor("#12ab34")).toBe(false);
});

test("explains what to do without a camera", async () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add card");
  click("Take the color with the camera");
  expect((await screen.findByRole("alert")).textContent).toContain("choose a color by hand");
});
