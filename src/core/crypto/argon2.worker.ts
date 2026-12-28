import { deriveKeyBytes } from "./argon2.service";
import { CryptoError, type CryptoErrorCode, type KdfConfig } from "./crypto.types";

export interface DeriveRequest {
  readonly masterPassword: string;
  readonly kdf: KdfConfig;
}

export type DeriveResponse =
  | { readonly keyBytes: Uint8Array<ArrayBuffer> }
  | { readonly errorCode: CryptoErrorCode };

self.onmessage = async (event: MessageEvent<DeriveRequest>) => {
  let response: DeriveResponse;
  try {
    response = { keyBytes: await deriveKeyBytes(event.data.masterPassword, event.data.kdf) };
  } catch (error) {
    response = { errorCode: error instanceof CryptoError ? error.code : "KEY_DERIVATION_FAILED" };
  }
  self.postMessage(response, {
    transfer: "keyBytes" in response ? [response.keyBytes.buffer] : [],
  });
};
