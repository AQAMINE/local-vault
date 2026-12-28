import type { DeriveRequest, DeriveResponse } from "./argon2.worker";
import { CryptoError, type KdfConfig } from "./crypto.types";

/**
 * Runs Argon2id in a worker used once and then terminated. The page stays
 * responsive, and the browser can release the worker's copy of the password.
 * Aborting the signal stops the work immediately.
 */
export function deriveKeyBytes(
  masterPassword: string,
  kdf: KdfConfig,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const worker = new Worker(new URL("./argon2.worker.ts", import.meta.url), { type: "module" });

    const finish = (settle: () => void) => {
      worker.terminate();
      signal?.removeEventListener("abort", onAbort);
      settle();
    };
    const onAbort = () => finish(() => reject(signal?.reason));

    signal?.addEventListener("abort", onAbort);
    worker.onerror = () => finish(() => reject(new CryptoError("KEY_DERIVATION_FAILED")));
    worker.onmessage = ({ data }: MessageEvent<DeriveResponse>) =>
      finish(() => {
        if ("keyBytes" in data) resolve(data.keyBytes);
        else reject(new CryptoError(data.errorCode));
      });

    const request: DeriveRequest = { masterPassword, kdf };
    worker.postMessage(request);
  });
}
