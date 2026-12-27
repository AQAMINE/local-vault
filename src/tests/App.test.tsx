import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { App } from "../app/App";

test("starts locked", () => {
  render(<App />);
  expect(screen.getByRole("status").textContent).toBe("Locked. No vault is open.");
});

test("Web Crypto is available", () => {
  expect(crypto.subtle).toBeDefined();
  expect(crypto.getRandomValues(new Uint8Array(12))).toHaveLength(12);
});