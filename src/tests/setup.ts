import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Vitest has no Web Workers, so unit tests call the same Argon2id code directly.
// The Playwright tests cover the real worker.
vi.mock("../core/crypto/argon2.client", () => import("../core/crypto/argon2.service"));

// jsdom does not have these methods yet. Tests that run without jsdom skip this.
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
}

afterEach(() => cleanup());
