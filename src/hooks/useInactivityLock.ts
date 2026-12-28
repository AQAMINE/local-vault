import { useEffect, useEffectEvent, useState } from "react";
import { watchInactivity } from "../core/security/inactivity-lock";

export const LOCK_DELAYS_MINUTES = [1, 5, 15, 30] as const;

/** The chosen delay lasts until the page is closed, because nothing is stored. */
export function useInactivityLock(isUnlocked: boolean, onTimeout: () => void) {
  const [minutes, setMinutes] = useState<number>(5);
  const handleTimeout = useEffectEvent(onTimeout);

  useEffect(() => {
    if (!isUnlocked) return;
    return watchInactivity(minutes * 60_000, () => handleTimeout());
  }, [isUnlocked, minutes]);

  return { minutes, setMinutes };
}
