import type { Notify } from "../components/common/Toast";
import type { VaultPayload } from "../core/vault/vault.types";

export interface EditorProps<T> {
  records: readonly T[];
  /** Every tag in the vault, to suggest them again. */
  knownTags: readonly string[];
  /** Returns false if the vault refused the change. */
  onChange: (change: (payload: VaultPayload) => VaultPayload) => boolean;
  onNotify: Notify;
  /** Tells the application that a form with unsaved text is open. */
  onEditingChange: (isEditing: boolean) => void;
}

export interface SectionProps<T> extends EditorProps<T> {
  onCopy: (text: string, label: string) => void;
}
