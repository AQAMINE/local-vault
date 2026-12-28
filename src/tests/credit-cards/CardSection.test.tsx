import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { createEmptyPayload } from "../../core/vault/vault-schema";
import type { VaultPayload } from "../../core/vault/vault.types";
import { CardSection } from "../../features/credit-cards/components/CardSection";
import { addCard } from "../../features/credit-cards/services/card.service";

const onCopy = vi.fn();
const onEditingChange = vi.fn();
beforeEach(() => vi.clearAllMocks());

const oneCard = addCard({
  holderName: "Amina",
  cardNumber: "4111111111111111",
  expiryMonth: 1,
  expiryYear: 2020,
  notes: "",
})(createEmptyPayload());

function Harness({ initial }: { initial: VaultPayload }) {
  const [payload, setPayload] = useState(initial);
  return (
    <CardSection
      records={payload.creditCards}
      onChange={(change) => {
        setPayload(change);
        return true;
      }}
      onCopy={onCopy}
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
  expect(screen.getAllByRole("alert")).toHaveLength(4);

  type("Name on card", "Karim");
  type("Card number", "3782 822463 10005");
  type("Expiry month", "5");
  type("Expiry year", "2031");
  click("Add");
  expect(screen.getByRole("listitem", { name: "Karim, ending in 0005" })).toBeDefined();
  expect(screen.getByText(/05\/2031/)).toBeDefined();
  expect(onEditingChange).toHaveBeenLastCalledWith(false);
});

test("masks the number until asked, and marks an expired card", () => {
  render(<Harness initial={oneCard} />);
  expect(screen.getByText("•••• •••• •••• 1111")).toBeDefined();
  expect(document.body.innerHTML).not.toMatch(/4111 ?1111/);
  expect(screen.getByText(/\(expired\)/)).toBeDefined();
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

test("edits, and deletes after confirmation", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<Harness initial={oneCard} />);
  click("Edit");
  type("Name on card", "Amina B");
  click("Apply changes");
  expect(screen.getByRole("listitem", { name: "Amina B, ending in 1111" })).toBeDefined();

  click("Delete");
  expect(screen.queryAllByRole("listitem")).toHaveLength(1);
  confirm.mockReturnValue(true);
  click("Delete");
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  confirm.mockRestore();
});

test("has no field for a CVV or PIN", () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add card");
  expect(screen.queryByLabelText(/cvv|pin|security code/i)).toBeNull();
});
