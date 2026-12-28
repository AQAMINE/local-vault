import type { VaultEnvelope } from "../crypto/crypto.types";
import { validateEnvelope } from "../crypto/envelope-validator";
import { migratePayload } from "./vault-migration";
import { validatePayload } from "./vault-schema";
import { VaultError, type VaultPayload } from "./vault.types";

/** Checked before the file is read into memory. */
export const MAX_FILE_BYTES = 15 * 1024 * 1024;

export function parseVaultFile(fileText: string): VaultEnvelope {
  let value: unknown;
  try {
    value = JSON.parse(fileText);
  } catch {
    throw new VaultError("INVALID_FILE");
  }
  return validateEnvelope(value);
}

export function serializeEnvelope(envelope: VaultEnvelope): string {
  return JSON.stringify(envelope, null, 2);
}

export function encodePayload(payload: VaultPayload): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(JSON.stringify(payload));
}

export function decodePayload(bytes: Uint8Array): VaultPayload {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new VaultError("INVALID_PAYLOAD");
  }
  return validatePayload(migratePayload(value));
}
