// @vitest-environment node
import { beforeAll, describe, expect, test, vi } from "vitest";
import { DEFAULT_KDF_PARAMETERS, deriveKeyBytes } from "../../core/crypto/argon2.service";
import { fromBase64, toBase64 } from "../../core/crypto/base64";
import type { KdfConfig, VaultEnvelope, VaultKey } from "../../core/crypto/crypto.types";
import { decryptEnvelope, encryptPayload } from "../../core/crypto/encryption.service";
import { MAX_PAYLOAD_BYTES, validateEnvelope } from "../../core/crypto/envelope-validator";
import { createVaultKey, deriveVaultKey } from "../../core/crypto/key-manager";

const PASSWORD = "correct horse battery staple";
const FAST_KDF: KdfConfig = {
  algorithm: "Argon2id",
  salt: toBase64(Uint8Array.from({ length: 16 }, (_, i) => i)),
  parameters: { memoryCost: 19_456, timeCost: 2, parallelism: 1 },
};

const encode = (text: string) => new TextEncoder().encode(text);
const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

function flipBit(base64: string, index: number): string {
  const bytes = fromBase64(base64)!;
  bytes[index]! ^= 1;
  return toBase64(bytes);
}

let vaultKey: VaultKey;
let envelope: VaultEnvelope;

beforeAll(async () => {
  vaultKey = await deriveVaultKey(PASSWORD, FAST_KDF);
  envelope = await encryptPayload(vaultKey, encode("secret payload"));
});

describe("Argon2id", () => {
  // Expected values were generated with the reference C implementation (argon2-cffi).
  test("matches the reference implementation", async () => {
    const strong = { ...FAST_KDF, parameters: DEFAULT_KDF_PARAMETERS };
    expect(Buffer.from(await deriveKeyBytes(PASSWORD, strong)).toString("hex")).toBe(
      "0d1a3c6523c8f06e4e0af9c515aa5b5448cfebd6838f2d52c3d8b6ef8ddc3c2e",
    );
    expect(Buffer.from(await deriveKeyBytes("caf\u00e9", FAST_KDF)).toString("hex")).toBe(
      "8b71d55708d018875daccfd05f113bdac25d2b1cc0675851b1ac10cfa651623e",
    );
  });

  test("gives the same key for both Unicode forms of an accent", async () => {
    expect(await deriveKeyBytes("cafe\u0301", FAST_KDF)).toEqual(
      await deriveKeyBytes("caf\u00e9", FAST_KDF),
    );
  });

  test("uses a new salt for every new vault", async () => {
    const [a, b] = await Promise.all([createVaultKey(PASSWORD), createVaultKey(PASSWORD)]);
    expect(a.kdf.salt).not.toBe(b.kdf.salt);
    expect(a.kdf.parameters).toEqual(DEFAULT_KDF_PARAMETERS);
  });

  test("returns a key that scripts cannot export", async () => {
    expect(vaultKey.key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey("raw", vaultKey.key)).rejects.toThrow();
  });

  test("rejects an empty or oversized password", async () => {
    await expect(deriveVaultKey("", FAST_KDF)).rejects.toMatchObject({ code: "INVALID_PASSWORD" });
    await expect(deriveVaultKey("x".repeat(1025), FAST_KDF)).rejects.toMatchObject({
      code: "INVALID_PASSWORD",
    });
  });

  test.each([
    ["too much memory", { memoryCost: 4_194_304 }],
    ["too little memory", { memoryCost: 8 }],
    ["too many passes", { timeCost: 1_000_000 }],
    ["too few passes", { timeCost: 1 }],
    ["zero parallelism", { parallelism: 0 }],
    ["unsupported parallelism", { parallelism: 4 }],
    ["a fraction", { timeCost: 2.5 }],
    ["NaN", { memoryCost: Number.NaN }],
    ["a string", { memoryCost: "65536" }],
  ])("rejects KDF parameters with %s", async (_name, change) => {
    const parameters = { ...FAST_KDF.parameters, ...change } as KdfConfig["parameters"];
    await expect(deriveVaultKey(PASSWORD, { ...FAST_KDF, parameters })).rejects.toMatchObject({
      code: "UNSAFE_KDF_PARAMETERS",
    });
  });

  test.each([
    ["empty", ""],
    ["too short", toBase64(new Uint8Array(15))],
    ["too long", toBase64(new Uint8Array(17))],
    ["not Base64", "!".repeat(24)],
    ["non-canonical Base64", "AAAAAAAAAAAAAAAAAAAAAB=="],
  ])("rejects a salt that is %s", async (_name, salt) => {
    await expect(deriveVaultKey(PASSWORD, { ...FAST_KDF, salt })).rejects.toMatchObject({
      code: "INVALID_ENVELOPE",
    });
  });
});

describe("AES-256-GCM", () => {
  test("decrypts what it encrypted, with a key derived again from the password", async () => {
    const { key } = await deriveVaultKey(PASSWORD, envelope.kdf);
    expect(decode(await decryptEnvelope(key, envelope))).toBe("secret payload");
  });

  test("handles empty and large payloads", async () => {
    const empty = await encryptPayload(vaultKey, new Uint8Array(0));
    expect(await decryptEnvelope(vaultKey.key, empty)).toHaveLength(0);

    const large = new Uint8Array(1_000_003).fill(7);
    const opened = await decryptEnvelope(vaultKey.key, await encryptPayload(vaultKey, large));
    expect(Buffer.compare(opened, large)).toBe(0);
  });

  test("rejects a payload over the size limit", async () => {
    await expect(
      encryptPayload(vaultKey, new Uint8Array(MAX_PAYLOAD_BYTES + 1)),
    ).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  });

  test("does not leave the payload readable in the envelope", () => {
    expect(JSON.stringify(envelope)).not.toContain("secret payload");
    expect(decode(fromBase64(envelope.ciphertext)!)).not.toContain("secret payload");
  });

  test("uses a different nonce and ciphertext every time", async () => {
    const payload = encode("same");
    const results = await Promise.all(
      Array.from({ length: 200 }, () => encryptPayload(vaultKey, payload)),
    );
    expect(new Set(results.map((result) => result.encryption.nonce)).size).toBe(200);
    expect(new Set(results.map((result) => result.ciphertext)).size).toBe(200);
  });

  test("fails with the wrong master password", async () => {
    const { key } = await deriveVaultKey("Correct horse battery staple", envelope.kdf);
    await expect(decryptEnvelope(key, envelope)).rejects.toMatchObject({
      code: "AUTHENTICATION_FAILED",
    });
  });

  test("fails if any part of the ciphertext or tag changes", async () => {
    const length = fromBase64(envelope.ciphertext)!.length;
    for (let i = 0; i < length; i++) {
      const tampered = { ...envelope, ciphertext: flipBit(envelope.ciphertext, i) };
      await expect(decryptEnvelope(vaultKey.key, tampered)).rejects.toMatchObject({
        code: "AUTHENTICATION_FAILED",
      });
    }
  });

  // The correct key is used here, so only the AAD or nonce can cause the failure.
  test.each<[string, (e: VaultEnvelope) => VaultEnvelope]>([
    ["salt", (e) => ({ ...e, kdf: { ...e.kdf, salt: flipBit(e.kdf.salt, 0) } })],
    [
      "memory cost",
      (e) => ({
        ...e,
        kdf: { ...e.kdf, parameters: { ...e.kdf.parameters, memoryCost: 19_457 } },
      }),
    ],
    [
      "time cost",
      (e) => ({ ...e, kdf: { ...e.kdf, parameters: { ...e.kdf.parameters, timeCost: 3 } } }),
    ],
    [
      "nonce",
      (e) => ({ ...e, encryption: { ...e.encryption, nonce: flipBit(e.encryption.nonce, 0) } }),
    ],
  ])("fails if the %s in the header changes", async (_name, modify) => {
    await expect(decryptEnvelope(vaultKey.key, modify(envelope))).rejects.toMatchObject({
      code: "AUTHENTICATION_FAILED",
    });
  });
});

describe("envelope validation", () => {
  test("accepts a valid envelope after a JSON round trip", () => {
    expect(validateEnvelope(JSON.parse(JSON.stringify(envelope)))).toEqual(envelope);
  });

  test.each<[string, string, (e: VaultEnvelope) => unknown]>([
    ["null", "INVALID_ENVELOPE", () => null],
    ["an array", "INVALID_ENVELOPE", () => []],
    ["another format", "INVALID_ENVELOPE", (e) => ({ ...e, format: "OTHER" })],
    ["a newer version", "UNSUPPORTED_VERSION", (e) => ({ ...e, version: 2 })],
    ["a text version", "INVALID_ENVELOPE", (e) => ({ ...e, version: "1" })],
    ["an unknown field", "INVALID_ENVELOPE", (e) => ({ ...e, hint: "my dog" })],
    [
      "a missing field",
      "INVALID_ENVELOPE",
      ({ format, version, kdf, encryption }) => ({ format, version, kdf, encryption }),
    ],
    [
      "another KDF",
      "INVALID_ENVELOPE",
      (e) => ({ ...e, kdf: { ...e.kdf, algorithm: "Argon2i" } }),
    ],
    [
      "another cipher",
      "INVALID_ENVELOPE",
      (e) => ({ ...e, encryption: { ...e.encryption, algorithm: "AES-256-CBC" } }),
    ],
    [
      "a shorter tag",
      "INVALID_ENVELOPE",
      (e) => ({ ...e, encryption: { ...e.encryption, tagLength: 96 } }),
    ],
    [
      "a short nonce",
      "INVALID_ENVELOPE",
      (e) => ({ ...e, encryption: { ...e.encryption, nonce: "AAAA" } }),
    ],
    ["a truncated ciphertext", "INVALID_ENVELOPE", (e) => ({ ...e, ciphertext: "AAAA" })],
    [
      "an oversized ciphertext",
      "PAYLOAD_TOO_LARGE",
      (e) => ({ ...e, ciphertext: "A".repeat(14_000_000) }),
    ],
  ])("rejects %s", (_name, code, modify) => {
    expect(() => validateEnvelope(modify(envelope))).toThrow(expect.objectContaining({ code }));
  });
});

test("errors and logs never contain the master password", async () => {
  const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
    vi.spyOn(console, method),
  );
  const { key } = await deriveVaultKey("wrong-password-123", envelope.kdf);
  const error: unknown = await decryptEnvelope(key, envelope).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(Error);
  expect(`${String(error)} ${(error as Error).stack} ${JSON.stringify(error)}`).not.toContain(
    "wrong-password-123",
  );
  for (const spy of spies) {
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  }
});