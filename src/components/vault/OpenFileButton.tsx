import { type ReactNode, useRef } from "react";
import { Button } from "../common/Button";
import type { IconName } from "../common/Icon";

interface Props {
  icon: IconName;
  variant?: "primary" | "plain";
  disabled?: boolean;
  onFile: (file: File) => void;
  children: ReactNode;
}

/** Opens a copy of a file. This works in every browser. */
export function OpenFileButton({ icon, variant = "plain", disabled, onFile, children }: Props) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        icon={icon}
        variant={variant}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".vault"
        aria-label="Vault file"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
