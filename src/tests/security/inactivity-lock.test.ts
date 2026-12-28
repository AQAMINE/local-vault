import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { watchInactivity } from "../../core/security/inactivity-lock";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const press = () => window.dispatchEvent(new Event("keydown"));

test("fires once after the period, and input restarts it", () => {
  const onTimeout = vi.fn();
  watchInactivity(60_000, onTimeout);
  vi.advanceTimersByTime(50_000);
  press();
  vi.advanceTimersByTime(59_999);
  expect(onTimeout).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(onTimeout).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(600_000);
  press();
  expect(onTimeout).toHaveBeenCalledOnce();
});

test.each(["focus", "keydown"])("locks on %s after the computer slept", (event) => {
  const onTimeout = vi.fn();
  watchInactivity(60_000, onTimeout);
  // The clock moves on, but no timer runs.
  vi.setSystemTime(Date.now() + 3_600_000);
  window.dispatchEvent(new Event(event));
  expect(onTimeout).toHaveBeenCalledOnce();
});

test("does nothing after it is stopped", () => {
  const onTimeout = vi.fn();
  watchInactivity(60_000, onTimeout)();
  vi.advanceTimersByTime(600_000);
  expect(onTimeout).not.toHaveBeenCalled();
});
