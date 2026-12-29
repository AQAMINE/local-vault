import { fireEvent, render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { useShortcuts } from "../hooks/useShortcuts";

const actions = { search: vi.fn(), save: vi.fn(), lock: vi.fn() };
beforeEach(() => vi.clearAllMocks());

function Harness({ isActive = true, hasWindow = false }) {
  useShortcuts(isActive, actions);
  return hasWindow && <dialog open />;
}

/** Returns true if the browser was told to do nothing itself. */
const press = (init: KeyboardEventInit) => !fireEvent.keyDown(window, init);

test("runs the action, also with an Arabic keyboard", () => {
  render(<Harness />);
  expect(press({ key: "k", ctrlKey: true })).toBe(true);
  expect(actions.search).toHaveBeenCalledOnce();
  press({ key: "س", code: "KeyS", ctrlKey: true });
  expect(actions.save).toHaveBeenCalledOnce();
  press({ key: "¬", code: "KeyL", altKey: true });
  expect(actions.lock).toHaveBeenCalledOnce();
});

test("ignores other keys, and a key that is held down", () => {
  render(<Harness />);
  expect(press({ key: "s" })).toBe(false);
  expect(press({ key: "S", ctrlKey: true, shiftKey: true })).toBe(false);
  // The right Alt key of many keyboards counts as Ctrl and Alt, and it types a letter.
  expect(press({ key: "ł", code: "KeyL", ctrlKey: true, altKey: true })).toBe(false);
  press({ key: "s", ctrlKey: true, repeat: true });
  for (const action of Object.values(actions)) expect(action).not.toHaveBeenCalled();
});

test("does nothing behind an open window or while locked", () => {
  const { rerender } = render(<Harness hasWindow />);
  expect(press({ key: "s", ctrlKey: true })).toBe(true);
  rerender(<Harness isActive={false} />);
  expect(press({ key: "s", ctrlKey: true })).toBe(false);
  expect(actions.save).not.toHaveBeenCalled();
});
