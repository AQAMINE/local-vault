/**
 * Copies secrets and clears the clipboard after a delay. This is best effort:
 * clipboard history tools may keep a copy, and a browser allows the clearing
 * only while the page has focus, so it may have to wait until the user returns.
 */
export class SecretClipboard {
  #timer: ReturnType<typeof setTimeout> | undefined;
  #isPending = false;

  async copy(text: string, clearAfterMs: number): Promise<void> {
    await navigator.clipboard.writeText(text);
    this.#forget();
    this.#isPending = true;
    this.#timer = setTimeout(this.clear, clearAfterMs);
    // If the user copies something else on this page, there is nothing left to clear.
    document.addEventListener("copy", this.#forget);
  }

  /** Does nothing unless a copied secret is still waiting to be cleared. */
  readonly clear = async (): Promise<void> => {
    if (!this.#isPending) return;
    try {
      if (!document.hasFocus()) throw new Error("The page has no focus");
      await navigator.clipboard.writeText("");
      this.#forget();
    } catch {
      window.addEventListener("focus", this.clear, { once: true });
    }
  };

  readonly #forget = (): void => {
    clearTimeout(this.#timer);
    this.#isPending = false;
    window.removeEventListener("focus", this.clear);
    document.removeEventListener("copy", this.#forget);
  };
}
