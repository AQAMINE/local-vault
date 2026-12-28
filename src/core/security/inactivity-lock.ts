const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
const RETURN_EVENTS = ["focus", "visibilitychange"] as const;

/**
 * Calls onTimeout once after a period without input. Timers stop while a
 * computer sleeps, so the clock is also checked when the user comes back.
 * Returns a function that stops watching.
 */
export function watchInactivity(timeoutMs: number, onTimeout: () => void): () => void {
  let lastActivity = Date.now();
  let timer: ReturnType<typeof setTimeout>;

  const check = () => {
    clearTimeout(timer);
    const remaining = lastActivity + timeoutMs - Date.now();
    if (remaining > 0) {
      timer = setTimeout(check, remaining);
    } else {
      stop();
      onTimeout();
    }
  };
  // The check comes first, so the input that wakes a computer cannot extend the time.
  const onActivity = () => {
    if (Date.now() - lastActivity >= timeoutMs) check();
    else lastActivity = Date.now();
  };
  const options = { capture: true, passive: true };
  const stop = () => {
    clearTimeout(timer);
    for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity, options);
    for (const name of RETURN_EVENTS) window.removeEventListener(name, check, options);
  };

  for (const name of ACTIVITY_EVENTS) window.addEventListener(name, onActivity, options);
  for (const name of RETURN_EVENTS) window.addEventListener(name, check, options);
  timer = setTimeout(check, timeoutMs);
  return stop;
}
