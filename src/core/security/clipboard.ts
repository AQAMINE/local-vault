/** Chrome needs the focus. Firefox and Safari also need a click or a key. */
const RETRY_EVENTS = ["focus", "click", "keydown"] as const;

/**
 * Copies secrets and clears the clipboard after a delay. This is best effort:
 * clipboard history tools may keep a copy, and a browser may allow the clearing
 * only when the user comes back to the page, or only after a click there.
 */
export class SecretClipboard {
  #timer: ReturnType<typeof setTimeout> | undefined;
  #isPending = false;
  #onBlocked: (() => void) | undefined;

  /** Calls onBlocked at most once, if the user is here but the browser wants a click first. */
  async copy(text: string, clearAfterMs: number, onBlocked?: () => void): Promise<void> {
    await navigator.clipboard.writeText(text);
    this.#forget();
    this.#isPending = true;
    this.#onBlocked = onBlocked;
    this.#timer = setTimeout(this.clear, clearAfterMs);
    // If the user copies something else on this page, there is nothing left to clear.
    document.addEventListener("copy", this.#forget);
  }

  /** Does nothing unless a copied secret is still waiting to be cleared. */
  readonly clear = async (): Promise<void> => {
    if (!this.#isPending) return;
    try {
      await navigator.clipboard.writeText("");
      this.#forget();
    } catch {
      // Adding the same listener twice has no effect, so this can fail many times.
      for (const name of RETRY_EVENTS) window.addEventListener(name, this.clear, true);
      if (this.#isPending && document.hasFocus()) {
        this.#onBlocked?.();
        this.#onBlocked = undefined;
      }
    }
  };

  readonly #forget = (): void => {
    clearTimeout(this.#timer);
    this.#isPending = false;
    for (const name of RETRY_EVENTS) window.removeEventListener(name, this.clear, true);
    document.removeEventListener("copy", this.#forget);
  };
}
