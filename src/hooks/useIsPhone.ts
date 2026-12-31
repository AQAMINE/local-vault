import { useSyncExternalStore } from "react";

/** The style sheets use the same width. */
const PHONE = "(max-width: 720px)";

// Tests in jsdom have no matchMedia, and get the layout for large screens.
const query = typeof window.matchMedia === "function" ? window.matchMedia(PHONE) : null;

function subscribe(onChange: () => void) {
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

/** True for a narrow screen, which gets its own navigation and shorter lists. */
export const useIsPhone = () => useSyncExternalStore(subscribe, () => query?.matches ?? false);
