// @vitest-environment node
import { expect, test, vi } from "vitest";
import * as argon2 from "../../core/crypto/argon2.service";
import { CryptoError, type KdfConfig } from "../../core/crypto/crypto.types";
import { decryptEnvelope, encryptPayload } from "../../core/crypto/encryption.service";
import { KDF_LIMITS } from "../../core/crypto/envelope-validator";
import { deriveVaultKey } from "../../core/crypto/key-manager";
import { encodePayload, parseVaultFile, serializeEnvelope } from "../../core/vault/vault-parser";
import { VaultManager } from "../../core/vault/vault-manager";
import { createEmptyPayload } from "../../core/vault/vault-schema";
import { VaultError } from "../../core/vault/vault.types";

const KDF: KdfConfig = {
  algorithm: "Argon2id",
  salt: "AAECAwQFBgcICQoLDA0ODw==",
  parameters: { memoryCost: 19_456, timeCost: 2, parallelism: 1 },
};

test("no change to a vault file is ever accepted as a different vault", async () => {
  const vaultKey = await deriveVaultKey("a long master password", KDF);
  const original = await encryptPayload(vaultKey, encodePayload(createEmptyPayload()));
  const fileText = serializeEnvelope(original);
  let accepted = 0;

  // Replaces every character of the file in turn, using the correct key.
  for (let i = 0; i < fileText.length; i++) {
    for (const character of ["0", "A", " ", '"', "}"]) {
      const changed = fileText.slice(0, i) + character + fileText.slice(i + 1);
      if (changed === fileText) continue;
      try {
        const envelope = parseVaultFile(changed);
        await decryptEnvelope(vaultKey.key, envelope);
        // Only a change to the spacing between fields may get this far.
        expect(envelope).toEqual(original);
        accepted++;
      } catch (error) {
        expect(error instanceof CryptoError || error instanceof VaultError).toBe(true);
      }
    }
  }
  expect(accepted).toBeLessThan(20);
});

test("Argon2id never starts for a file that asks for too much", async () => {
  const derive = vi.spyOn(argon2, "deriveKeyBytes");
  const vaultKey = await deriveVaultKey("a long master password", KDF);
  const envelope = await encryptPayload(vaultKey, encodePayload(createEmptyPayload()));
  derive.mockClear();

  for (const change of [
    { memoryCost: KDF_LIMITS.memoryCost.max + 1 },
    { timeCost: KDF_LIMITS.timeCost.max + 1 },
    { memoryCost: 1e308 },
    { timeCost: -1 },
    { parallelism: 1_000 },
  ]) {
    const parameters = { ...KDF.parameters, ...change };
    const content = JSON.stringify({ ...envelope, kdf: { ...KDF, parameters } });
    const manager = new VaultManager();
    await expect(manager.importFile(new File([content], "x.vault"))).rejects.toMatchObject({
      code: "UNSAFE_KDF_PARAMETERS",
    });
    await expect(manager.unlock("a long master password")).rejects.toMatchObject({
      code: "WRONG_STATE",
    });
  }
  expect(derive).not.toHaveBeenCalled();
});

test("special property names cannot change objects in the application", () => {
  for (const content of [
    '{"__proto__":{"format":"MYVAULT","version":1}}',
    '{"constructor":{"prototype":{"polluted":true}}}',
    '{"format":"MYVAULT","version":1,"__proto__":{"polluted":true}}',
  ]) {
    expect(() => parseVaultFile(content)).toThrow();
  }
  expect("polluted" in {}).toBe(false);
});
