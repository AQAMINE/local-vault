import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { App } from "../app/App";

test("starts locked", () => {
  render(<App />);
  expect(screen.getByRole("button", { name: "Create new vault" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "Lock" })).toBeNull();
});

test("Web Crypto is available", () => {
  expect(crypto.subtle).toBeDefined();
  expect(crypto.getRandomValues(new Uint8Array(12))).toHaveLength(12);
});
