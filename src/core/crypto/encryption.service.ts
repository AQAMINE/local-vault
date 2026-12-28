import { fromBase64, toBase64 } from "./base64";
import {
  CryptoError,
  type EnvelopeHeader,
  type VaultEnvelope,
  type VaultKey,
} from "./crypto.types";
import { MAX_PAYLOAD_BYTES, NONCE_BYTES, validateEnvelope } from "./envelope-validator";

/**
 * Canonical encoding of the header: a JSON array with a fixed order, as UTF-8.
 * Never change it for version 1, or existing vaults will stop opening.
 */
function encodeAad(header: EnvelopeHeader): Uint8Array<ArrayBuffer> {
  const { format, version, kdf, encryption } = header;
  return new TextEncoder().encode(
    JSON.stringify([
      format,
      version,
      kdf.algorithm,
      kdf.salt,
      kdf.parameters.memoryCost,
      kdf.parameters.timeCost,
      kdf.parameters.parallelism,
      encryption.algorithm,
      encryption.nonce,
      encryption.tagLength,
    ]),
  );
}

function gcmParams(header: EnvelopeHeader, nonce: Uint8Array<ArrayBuffer>): AesGcmParams {
  return {
    name: "AES-GCM",
    iv: nonce,
    additionalData: encodeAad(header),
    tagLength: header.encryption.tagLength,
  };
}

/** Every call uses a new random nonce. */
export async function encryptPayload(
  vaultKey: VaultKey,
  payload: Uint8Array<ArrayBuffer>,
): Promise<VaultEnvelope> {
  if (payload.length > MAX_PAYLOAD_BYTES) throw new CryptoError("PAYLOAD_TOO_LARGE");

  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  const header: EnvelopeHeader = {
    format: "MYVAULT",
    version: 1,
    kdf: vaultKey.kdf,
    encryption: { algorithm: "AES-256-GCM", nonce: toBase64(nonce), tagLength: 128 },
  };
  const ciphertext = await crypto.subtle.encrypt(gcmParams(header, nonce), vaultKey.key, payload);
  return { ...header, ciphertext: toBase64(new Uint8Array(ciphertext)) };
}

/** Throws AUTHENTICATION_FAILED for a wrong password and for any modification. */
export async function decryptEnvelope(
  key: CryptoKey,
  envelope: VaultEnvelope,
): Promise<Uint8Array<ArrayBuffer>> {
  const valid = validateEnvelope(envelope);
  const nonce = fromBase64(valid.encryption.nonce);
  const ciphertext = fromBase64(valid.ciphertext);
  if (!nonce || !ciphertext) throw new CryptoError("INVALID_ENVELOPE");

  try {
    return new Uint8Array(await crypto.subtle.decrypt(gcmParams(valid, nonce), key, ciphertext));
  } catch {
    throw new CryptoError("AUTHENTICATION_FAILED");
  }
}