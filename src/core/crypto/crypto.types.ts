export interface KdfParameters {
  /** Memory in KiB. */
  readonly memoryCost: number;
  /** Number of passes over the memory. */
  readonly timeCost: number;
  readonly parallelism: number;
}

export interface KdfConfig {
  readonly algorithm: "Argon2id";
  /** Base64, 16 bytes. */
  readonly salt: string;
  readonly parameters: KdfParameters;
}

export interface EncryptionConfig {
  readonly algorithm: "AES-256-GCM";
  /** Base64, 12 bytes. */
  readonly nonce: string;
  /** Bits. */
  readonly tagLength: 128;
}

/** Everything in the file except the ciphertext. All of it is authenticated. */
export interface EnvelopeHeader {
  readonly format: "MYVAULT";
  readonly version: 1;
  readonly kdf: KdfConfig;
  readonly encryption: EncryptionConfig;
}

export interface VaultEnvelope extends EnvelopeHeader {
  /** Base64, encrypted payload followed by the 16-byte GCM tag. */
  readonly ciphertext: string;
}

/** A key together with the salt and parameters that produced it. */
export interface VaultKey {
  readonly key: CryptoKey;
  readonly kdf: KdfConfig;
}

const ERROR_MESSAGES = {
  INVALID_PASSWORD: "The master password is empty or too long.",
  INVALID_ENVELOPE: "This is not a valid vault file.",
  UNSUPPORTED_VERSION: "This vault file version is not supported.",
  UNSAFE_KDF_PARAMETERS: "This vault file uses key derivation settings that are not allowed.",
  PAYLOAD_TOO_LARGE: "The vault is too large.",
  KEY_DERIVATION_FAILED: "The key could not be derived.",
  AUTHENTICATION_FAILED: "Wrong master password, or the file was modified or damaged.",
} as const;

export type CryptoErrorCode = keyof typeof ERROR_MESSAGES;

/** Carries only a fixed message, so it can never contain a secret. */
export class CryptoError extends Error {
  readonly code: CryptoErrorCode;

  constructor(code: CryptoErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "CryptoError";
    this.code = code;
  }
}