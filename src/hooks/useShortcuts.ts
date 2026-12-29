import { useEffect, useEffectEvent } from "react";

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);

export const SHORTCUTS = {
  search: { label: IS_MAC ? "⌘ K" : "Ctrl + K", aria: IS_MAC ? "Meta+K" : "Control+K" },
  save: { label: IS_MAC ? "⌘ S" : "Ctrl + S", aria: IS_MAC ? "Meta+S" : "Control+S" },
  lock: { label: IS_MAC ? "⌥ L" : "Alt + L", aria: "Alt+L" },
} as const;

type Name = keyof typeof SHORTCUTS;

/** Arabic keyboards have no Latin letters, so the place of the key counts there. */
const letterOf = ({ key, code }: KeyboardEvent) =>
  /^[a-z]$/i.test(key) ? key.toLowerCase() : code.replace(/^Key/, "").toLowerCase();

function findShortcut(event: KeyboardEvent): Name | null {
  const isMain = IS_MAC ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  if (event.shiftKey) return null;
  const letter = letterOf(event);
  if (isMain && !event.altKey) return letter === "k" ? "search" : letter === "s" ? "save" : null;
  const isAlt = event.altKey && !event.ctrlKey && !event.metaKey;
  return isAlt && letter === "l" ? "lock" : null;
}

/**
 * Works while the vault is unlocked. An open window keeps the shortcuts from
 * doing anything, because it may hold text that is not in the vault yet.
 */
export function useShortcuts(isActive: boolean, actions: Record<Name, () => void>): void {
  const run = useEffectEvent((name: Name) => actions[name]());

  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const name = findShortcut(event);
      if (!name) return;
      // Always, so that the browser does not offer to save the page itself.
      event.preventDefault();
      if (!event.repeat && !document.querySelector("dialog[open]")) run(name);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isActive]);
}
