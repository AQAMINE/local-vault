import { useEffect, useState } from "react";

/** Remembers which record is in the form: its id, "new", or null for no form. */
export function useEditing<T extends { readonly id: string }>(
  records: readonly T[],
  onEditingChange: (isEditing: boolean) => void,
) {
  const [editing, setEditing] = useState<string | null>(null);
  const isEditing = editing !== null;

  useEffect(() => {
    onEditingChange(isEditing);
    return () => onEditingChange(false);
  }, [isEditing, onEditingChange]);

  const edited = records.find(({ id }) => id === editing) ?? null;
  return { edited, isEditing, setEditing };
}
