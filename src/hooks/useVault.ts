import { useSyncExternalStore } from "react";
import { VaultManager } from "../core/vault/vault-manager";

const manager = new VaultManager();

export function useVault() {
  const vault = useSyncExternalStore(manager.subscribe, manager.getSnapshot);
  return { vault, manager };
}
