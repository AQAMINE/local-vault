import sodium from "libsodium-wrappers-sumo";
import { fromBase64 } from "./base64";
import { CryptoError, type KdfConfig, type KdfParameters } from "./crypto.types";
import { validateKdfConfig } from "./envelope-validator";

export const DEFAULT_KDF_PARAMETERS: KdfParameters = {
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
};

const KEY_BYTES = 32;
const MAX_PASSWORD_CHARS = 1024;

/**
 * Derives 32 raw key bytes. The caller must overwrite them after use.
 * libsodium always runs Argon2id with parallelism 1.
 */
export async function deriveKeyBytes(
  masterPassword: string,
  kdf: KdfConfig,
): Promise<Uint8Array<ArrayBuffer>> {
  if (masterPassword.length === 0 || masterPassword.length > MAX_PASSWORD_CHARS) {
    throw new CryptoError("INVALID_PASSWORD");
  }
  const { salt, parameters } = validateKdfConfig(kdf);
  const saltBytes = fromBase64(salt);
  if (!saltBytes) throw new CryptoError("INVALID_ENVELOPE");

  await sodium.ready;

  // NFC makes "é" the same bytes on every keyboard and operating system.
  const passwordBytes = new TextEncoder().encode(masterPassword.normalize("NFC"));
  try {
    const derived = sodium.crypto_pwhash(
      KEY_BYTES,
      passwordBytes,
      saltBytes,
      parameters.timeCost,
      parameters.memoryCost * 1024,
      sodium.crypto_pwhash_ALG_ARGON2ID13,
    );
    const keyBytes = new Uint8Array(derived);
    derived.fill(0);
    return keyBytes;
  } catch {
    throw new CryptoError("KEY_DERIVATION_FAILED");
  } finally {
    passwordBytes.fill(0);
  }
}