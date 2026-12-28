import { deriveKeyBytes } from "./argon2.client";
import { DEFAULT_KDF_PARAMETERS } from "./argon2.service";
import { toBase64 } from "./base64";
import type { KdfConfig, VaultKey } from "./crypto.types";
import { SALT_BYTES, validateKdfConfig } from "./envelope-validator";

/** For a new vault: generates a fresh random salt. */
export function createVaultKey(masterPassword: string, signal?: AbortSignal): Promise<VaultKey> {
  const kdf: KdfConfig = {
    algorithm: "Argon2id",
    salt: toBase64(crypto.getRandomValues(new Uint8Array(SALT_BYTES))),
    parameters: DEFAULT_KDF_PARAMETERS,
  };
  return deriveVaultKey(masterPassword, kdf, signal);
}

/** For an existing vault: uses the salt and parameters stored in the file. */
export async function deriveVaultKey(
  masterPassword: string,
  kdf: KdfConfig,
  signal?: AbortSignal,
): Promise<VaultKey> {
  const validKdf = validateKdfConfig(kdf);
  const keyBytes = await deriveKeyBytes(masterPassword, validKdf, signal);
  try {
    // extractable = false: scripts can use the key but cannot read its bytes.
    const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
    return { key, kdf: validKdf };
  } finally {
    keyBytes.fill(0);
  }
}
