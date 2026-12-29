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

export type CryptoErrorCode =
  | "INVALID_PASSWORD"
  | "INVALID_ENVELOPE"
  | "UNSUPPORTED_VERSION"
  | "UNSAFE_KDF_PARAMETERS"
  | "PAYLOAD_TOO_LARGE"
  | "KEY_DERIVATION_FAILED"
  | "AUTHENTICATION_FAILED";

/** Carries only a code, so it can never contain a secret. The texts are in src/i18n. */
export class CryptoError extends Error {
  readonly code: CryptoErrorCode;

  constructor(code: CryptoErrorCode) {
    super(code);
    this.name = "CryptoError";
    this.code = code;
  }
}
