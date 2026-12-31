import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { deleteRecord } from "../../core/vault/vault-trash";
import { createEmptyPayload, validatePayload } from "../../core/vault/vault-schema";
import type { CardDetails, CardInput } from "../../features/credit-cards/card.types";
import { mainColor } from "../../features/credit-cards/card-color";
import {
  parseCardInput,
  parseCardNumber,
  passesLuhn,
} from "../../features/credit-cards/card.validation";
import {
  addCard,
  editCard,
  findCards,
  formatCardNumber,
  isExpired,
  isLightColor,
  maskCardNumber,
} from "../../features/credit-cards/services/card.service";

const VISA = "4111111111111111";
const AMEX = "378282246310005";

const details = (change: Partial<CardDetails> = {}): CardDetails => ({
  holderName: "Amina Test",
  cardNumber: VISA,
  expiryMonth: 12,
  expiryYear: 2030,
  color: "",
  notes: "",
  tags: [],
  ...change,
});

const input = (change: Partial<CardInput> = {}): CardInput => ({
  holderName: " Amina Test ",
  cardNumber: "4111 1111-1111 1111",
  expiryMonth: "12",
  expiryYear: "2030",
  color: "",
  notes: "",
  tags: [],
  ...change,
});

beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") }));
afterEach(() => void vi.useRealTimers());

describe("add, edit and delete", () => {
  test("adds a record that the vault accepts", () => {
    const payload = addCard(details())(createEmptyPayload());
    expect(payload.creditCards[0]).toMatchObject({
      ...details(),
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    expect(validatePayload(payload)).toEqual(payload);
  });

  test("editing keeps the id, creation date and other cards", () => {
    const payload = addCard(details({ holderName: "Other" }))(
      addCard(details())(createEmptyPayload()),
    );
    vi.setSystemTime(new Date("2026-02-01T00:00:00Z"));
    const before = payload.creditCards[0]!;
    const edited = editCard(before.id, details({ expiryYear: 2031 }))(payload);
    expect(edited.creditCards[0]).toEqual({
      ...before,
      expiryYear: 2031,
      updatedAt: "2026-02-01T00:00:00.000Z",
    });
    expect(edited.creditCards[1]).toBe(payload.creditCards[1]);
  });

  test("deletes only the chosen card", () => {
    const payload = addCard(details({ holderName: "Other" }))(
      addCard(details())(createEmptyPayload()),
    );
    const left = deleteRecord(payload.creditCards[0]!.id)(payload);
    expect(left.creditCards.map(({ holderName }) => holderName)).toEqual(["Other"]);
  });
});

describe("card number", () => {
  test.each([VISA, AMEX, "5555555555554444", "6011111111111117"])("accepts %s", (number) => {
    expect(parseCardNumber(number)).toBe(number);
  });

  test("detects every single wrong digit", () => {
    for (let i = 0; i < VISA.length; i++) {
      for (let digit = 0; digit <= 9; digit++) {
        const changed = VISA.slice(0, i) + digit + VISA.slice(i + 1);
        expect(passesLuhn(changed)).toBe(changed === VISA);
      }
    }
  });

  test.each(["", "4111", "4111111111111112", "4111x11111111111", "0".repeat(16), "4".repeat(20)])(
    "rejects %j",
    (number) => expect(parseCardNumber(number)).toBeNull(),
  );

  test("masks everything except the last four digits", () => {
    expect(maskCardNumber(VISA)).toBe("•••• •••• •••• 1111");
    expect(maskCardNumber(AMEX)).toBe("•••• •••• •••• 0005");
    expect(formatCardNumber(VISA)).toBe("4111 1111 1111 1111");
  });
});

describe("card color", () => {
  /** Pixels of the given colors, each as many times as asked. */
  const pixels = (...parts: [amount: number, red: number, green: number, blue: number][]) =>
    parts.flatMap(([amount, ...color]) =>
      Array.from({ length: amount }, () => [...color, 255]).flat(),
    );

  test("takes the largest color, not the text or the chip", () => {
    expect(mainColor(pixels([90, 255, 255, 255], [200, 20, 60, 160], [70, 230, 200, 110]))).toBe(
      "#143ca0",
    );
  });

  test("takes the middle of light and shadow on one card", () => {
    expect(mainColor(pixels([50, 180, 30, 40], [50, 200, 40, 50], [20, 0, 0, 0]))).toBe("#be232d");
  });

  test("knows which colors need dark text", () => {
    expect(["#f3f1ea", "#b9bec6", "#c9a24a"].every(isLightColor)).toBe(true);
    expect(["#1b1d22", "#1f56c5", "#b8242f", "#0f7a52"].some(isLightColor)).toBe(false);
  });
});

describe("form values", () => {
  test("cleans valid values", () => {
    expect(parseCardInput(input())).toEqual({ details: details() });
    expect(parseCardInput(input({ expiryMonth: "1", expiryYear: "31" }))).toEqual({
      details: details({ expiryMonth: 1, expiryYear: 2031 }),
    });
  });

  test.each(["05/31", "05/2031", " 5 / 31 "])("accepts the whole date %s in the month", (text) => {
    expect(parseCardInput(input({ expiryMonth: text, expiryYear: "" }))).toEqual({
      details: details({ expiryMonth: 5, expiryYear: 2031 }),
    });
  });

  test.each<[keyof CardInput, string]>([
    ["holderName", "  "],
    ["holderName", "x".repeat(2_001)],
    ["cardNumber", "1234"],
    ["expiryMonth", "0"],
    ["expiryMonth", "13"],
    ["expiryMonth", ""],
    ["expiryMonth", "1.5"],
    ["expiryYear", "1999"],
    ["expiryYear", "2101"],
    ["expiryYear", "203"],
    ["expiryYear", ""],
    ["notes", "x".repeat(20_001)],
  ])("rejects a wrong %s", (field, value) => {
    const result = parseCardInput(input({ [field]: value }));
    expect("errors" in result && Object.keys(result.errors)).toEqual([field]);
  });

  test("a card expires after the last day of its month", () => {
    const card = { expiryMonth: 12, expiryYear: 2026 };
    expect(isExpired(card, new Date(2026, 11, 31, 23, 59))).toBe(false);
    expect(isExpired(card, new Date(2027, 0, 1))).toBe(true);
  });
});

test("searches the name, notes and last four digits, but not the full number", () => {
  const { creditCards } = [
    details({ holderName: "Zineb", notes: "Work card" }),
    details({ holderName: "Karim", cardNumber: AMEX }),
  ].reduce((payload, card) => addCard(card)(payload), createEmptyPayload());
  const names = (query: string) => findCards(creditCards, query).map((card) => card.holderName);

  expect(names("")).toEqual(["Karim", "Zineb"]);
  expect(names("ZIN")).toEqual(["Zineb"]);
  expect(names("work")).toEqual(["Zineb"]);
  expect(names("0005")).toEqual(["Karim"]);
  expect(names("378282")).toEqual([]);
});
