import { type RefObject, useLayoutEffect } from "react";

/**
 * The keyboard of a phone covers the bottom of the page without changing its size.
 * This gives the covered height to the style sheet as --keyboard.
 */
export function useKeyboardSpace(element: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const visible = window.visualViewport;
    if (!visible) return;
    const update = () => {
      // Zooming with two fingers also makes the visible part smaller.
      const isZoomed = visible.scale > 1.01;
      const covered = window.innerHeight - visible.height - visible.offsetTop;
      const height = isZoomed ? 0 : Math.max(0, Math.round(covered));
      const box = element.current;
      if (!box || box.style.getPropertyValue("--keyboard") === `${height}px`) return;
      box.style.setProperty("--keyboard", `${height}px`);
      if (height > 0 && box.contains(document.activeElement)) {
        document.activeElement?.scrollIntoView({ block: "nearest" });
      }
    };
    update();
    visible.addEventListener("resize", update);
    visible.addEventListener("scroll", update);
    return () => {
      visible.removeEventListener("resize", update);
      visible.removeEventListener("scroll", update);
    };
  }, [element]);
}
