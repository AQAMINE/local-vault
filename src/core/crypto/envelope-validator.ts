import { fromBase64 } from "./base64";
import { CryptoError, type KdfConfig, type VaultEnvelope } from "./crypto.types";

export const SALT_BYTES = 16;
export const NONCE_BYTES = 12;
export const TAG_BYTES = 16;
export const MAX_PAYLOAD_BYTES = 10 * 1024 * 1024;

/** The maximums stop a malicious file from exhausting memory or CPU. */
export const KDF_LIMITS = {
  memoryCost: { min: 19_456, max: 262_144 },
  timeCost: { min: 2, max: 10 },
  parallelism: { min: 1, max: 1 },
} as const;

const MAX_CIPHERTEXT_CHARS = 4 * Math.ceil((MAX_PAYLOAD_BYTES + TAG_BYTES) / 3);

/** Unknown fields are rejected, because they would not be authenticated. */
export function hasExactKeys<K extends string>(
  value: unknown,
  keys: readonly K[],
): value is Record<K, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return (
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))
  );
}

function isBase64OfLength(value: unknown, byteLength: number): value is string {
  return (
    typeof value === "string" &&
    value.length === 4 * Math.ceil(byteLength / 3) &&
    fromBase64(value)?.length === byteLength
  );
}

function isWithin(value: unknown, limit: { min: number; max: number }): value is number {
  return Number.isInteger(value) && Number(value) >= limit.min && Number(value) <= limit.max;
}

/** Call this before running Argon2id on any configuration. */
export function validateKdfConfig(value: unknown): KdfConfig {
  if (
    !hasExactKeys(value, ["algorithm", "salt", "parameters"]) ||
    value.algorithm !== "Argon2id" ||
    !isBase64OfLength(value.salt, SALT_BYTES) ||
    !hasExactKeys(value.parameters, ["memoryCost", "timeCost", "parallelism"])
  ) {
    throw new CryptoError("INVALID_ENVELOPE");
  }

  const { memoryCost, timeCost, parallelism } = value.parameters;
  if (
    !isWithin(memoryCost, KDF_LIMITS.memoryCost) ||
    !isWithin(timeCost, KDF_LIMITS.timeCost) ||
    !isWithin(parallelism, KDF_LIMITS.parallelism)
  ) {
    throw new CryptoError("UNSAFE_KDF_PARAMETERS");
  }

  return {
    algorithm: "Argon2id",
    salt: value.salt,
    parameters: { memoryCost, timeCost, parallelism },
  };
}

/** Checks the whole envelope and returns a clean copy of it. */
export function validateEnvelope(value: unknown): VaultEnvelope {
  if (typeof value !== "object" || value === null) throw new CryptoError("INVALID_ENVELOPE");
  if (!("format" in value) || value.format !== "MYVAULT") {
    throw new CryptoError("INVALID_ENVELOPE");
  }
  if (!("version" in value) || !Number.isInteger(value.version)) {
    throw new CryptoError("INVALID_ENVELOPE");
  }
  if (value.version !== 1) throw new CryptoError("UNSUPPORTED_VERSION");

  if (
    !hasExactKeys(value, ["format", "version", "kdf", "encryption", "ciphertext"]) ||
    !hasExactKeys(value.encryption, ["algorithm", "nonce", "tagLength"]) ||
    value.encryption.algorithm !== "AES-256-GCM" ||
    value.encryption.tagLength !== TAG_BYTES * 8 ||
    !isBase64OfLength(value.encryption.nonce, NONCE_BYTES) ||
    typeof value.ciphertext !== "string"
  ) {
    throw new CryptoError("INVALID_ENVELOPE");
  }

  const kdf = validateKdfConfig(value.kdf);

  if (value.ciphertext.length > MAX_CIPHERTEXT_CHARS) throw new CryptoError("PAYLOAD_TOO_LARGE");
  const ciphertext = fromBase64(value.ciphertext);
  if (!ciphertext || ciphertext.length < TAG_BYTES) throw new CryptoError("INVALID_ENVELOPE");

  return {
    format: "MYVAULT",
    version: 1,
    kdf,
    encryption: { algorithm: "AES-256-GCM", nonce: value.encryption.nonce, tagLength: 128 },
    ciphertext: value.ciphertext,
  };
}
