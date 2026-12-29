import { useEffect, useState } from "react";
import { SecretClipboard } from "../core/security/clipboard";

const clipboard = new SecretClipboard();

export const CLEAR_DELAYS_SECONDS = [15, 30, 60] as const;

/** The chosen delay lasts until the page is closed, because nothing is stored. */
export function useSecretClipboard(isUnlocked: boolean) {
  const [clearAfterSeconds, setClearAfterSeconds] = useState<number>(30);

  // Locking clears a copied secret without waiting for the delay.
  useEffect(() => {
    if (!isUnlocked) void clipboard.clear();
  }, [isUnlocked]);

  const copy = (text: string, onBlocked: () => void) =>
    clipboard.copy(text, clearAfterSeconds * 1000, onBlocked);
  return { copy, clearAfterSeconds, setClearAfterSeconds };
}
