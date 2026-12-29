/**
 * The only file that uses browser storage. It keeps the choices of an
 * appearance and a language, and nothing about the vault. Only the listed
 * values are ever written or read.
 */
export function storedChoice<T extends string>(key: string, values: readonly T[]) {
  return {
    /** Null if nothing was chosen. */
    load(): T | null {
      try {
        const stored = localStorage.getItem(key);
        return values.find((value) => value === stored) ?? null;
      } catch {
        return null;
      }
    },
    /** Null goes back to the automatic choice. */
    save(choice: T | null): void {
      try {
        if (choice === null) localStorage.removeItem(key);
        else if (values.includes(choice)) localStorage.setItem(key, choice);
      } catch {
        // Storage can be blocked. The choice then lasts until the page is closed.
      }
    },
  };
}
