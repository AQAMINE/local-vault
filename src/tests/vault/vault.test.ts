// @vitest-environment node
import { describe, expect, test } from "vitest";
import { encryptPayload } from "../../core/crypto/encryption.service";
import { deriveVaultKey } from "../../core/crypto/key-manager";
import { MAX_FILE_BYTES, parseVaultFile, serializeEnvelope } from "../../core/vault/vault-parser";
import { VaultManager } from "../../core/vault/vault-manager";
import { migratePayload } from "../../core/vault/vault-migration";
import { createEmptyPayload, validatePayload } from "../../core/vault/vault-schema";
import type { CreditCardRecord, PasswordRecord, VaultPayload } from "../../core/vault/vault.types";

const PASSWORD = "a long master password";
const NOW = "2026-01-02T03:04:05.678Z";

const samplePassword = (title = "Example"): PasswordRecord => ({
  id: crypto.randomUUID(),
  title,
  icon: "",
  url: "https://example.com",
  username: "someone",
  password: "pä$$ 🔑 \"quoted\"",
  passwordChangedAt: NOW,
  history: [{ password: "before", replacedAt: NOW }],
  notes: "line 1\nline 2",
  tags: ["Work"],
  favorite: true,
  createdAt: NOW,
  updatedAt: NOW,
});

const sampleCard = (): CreditCardRecord => ({
  id: crypto.randomUUID(),
  holderName: "Test Holder",
  cardNumber: "4111111111111111",
  expiryMonth: 12,
  expiryYear: 2030,
  securityCode: "",
  color: "",
  notes: "",
  tags: [],
  createdAt: NOW,
  updatedAt: NOW,
});

const addPassword = (record: PasswordRecord) => (payload: VaultPayload) => ({
  ...payload,
  passwords: [...payload.passwords, record],
});

const vaultFile = (content: string, name = "test.vault") => new File([content], name);

/** An in-memory stand-in for a file on disk. Nothing is stored until close(). */
class FakeDiskFile {
  readonly name = "disk.vault";
  content: string;
  lastModified = 1;
  failOnClose = false;
  beforeClose: () => void = () => undefined;

  constructor(content = "") {
    this.content = content;
  }

  async getFile() {
    return new File([this.content], this.name, { lastModified: this.lastModified });
  }

  async createWritable() {
    let pending = "";
    return {
      write: async (text: string) => void (pending = text),
      close: async () => {
        this.beforeClose();
        if (this.failOnClose) throw new DOMException("Disk full", "QuotaExceededError");
        this.content = pending;
        this.lastModified++;
      },
      abort: async () => undefined,
    };
  }

  get handle() {
    return this as unknown as FileSystemFileHandle;
  }
}

async function newVault() {
  const manager = new VaultManager();
  await manager.create(PASSWORD);
  return manager;
}

async function openVault(content: string) {
  const manager = new VaultManager();
  await manager.importFile(vaultFile(content));
  await manager.unlock(PASSWORD);
  return manager;
}

describe("create, export, import and unlock", () => {
  test("a new vault is empty and unsaved", async () => {
    const manager = await newVault();
    expect(manager.getSnapshot()).toMatchObject({
      status: "unlocked",
      isDirty: true,
      payload: createEmptyPayload(),
    });
  });

  test.each(["short", "password1234"])("rejects the master password %s", async (password) => {
    await expect(new VaultManager().create(password)).rejects.toMatchObject({
      code: "WEAK_PASSWORD",
    });
  });

  test("keeps all data through several save and import cycles", async () => {
    let manager = await newVault();
    manager.update((payload) => ({ ...payload, creditCards: [sampleCard()] }));
    const nonces = new Set<string>();

    for (let cycle = 0; cycle < 4; cycle++) {
      manager.update(addPassword(samplePassword(`Entry ${cycle}`)));
      const expected = manager.getSnapshot().payload;
      const { fileText } = await manager.exportFile();
      nonces.add(parseVaultFile(fileText).encryption.nonce);

      manager = await openVault(fileText);
      expect(manager.getSnapshot()).toMatchObject({ status: "unlocked", isDirty: false });
      expect(manager.getSnapshot().payload).toEqual({
        ...expected,
        lastBackupAt: expect.any(String),
      });
    }
    expect(manager.getSnapshot().payload?.passwords).toHaveLength(4);
    expect(nonces.size).toBe(4);
  });

  test("the exported file contains no readable data", async () => {
    const manager = await newVault();
    manager.update(addPassword(samplePassword("VisibleTitle")));
    const { fileText } = await manager.exportFile();

    expect(Object.keys(JSON.parse(fileText))).toEqual([
      "format",
      "version",
      "kdf",
      "encryption",
      "ciphertext",
    ]);
    const decoded = fileText + atob(parseVaultFile(fileText).ciphertext);
    for (const secret of [PASSWORD, "VisibleTitle", "someone", "example.com", "passwords"]) {
      expect(decoded).not.toContain(secret);
    }
  });

  test("a wrong password leaves the vault locked, and the right one still works", async () => {
    const { fileText } = await (await newVault()).exportFile();
    const manager = new VaultManager();
    await manager.importFile(vaultFile(fileText));

    await expect(manager.unlock("another long password")).rejects.toMatchObject({
      code: "AUTHENTICATION_FAILED",
    });
    expect(manager.getSnapshot()).toMatchObject({ status: "locked", payload: null });

    await manager.unlock(PASSWORD);
    expect(manager.getSnapshot().status).toBe("unlocked");
  });
});

describe("bad files", () => {
  test.each([
    ["empty", "", "INVALID_FILE"],
    ["not JSON", "hello", "INVALID_FILE"],
    ["another JSON file", '{"a":1}', "INVALID_ENVELOPE"],
    ["deeply nested JSON", "[".repeat(200_000), "INVALID_FILE"],
    ["too large", " ".repeat(MAX_FILE_BYTES + 1), "FILE_TOO_LARGE"],
  ])("rejects a file that is %s", async (_name, content, code) => {
    const manager = new VaultManager();
    await expect(manager.importFile(vaultFile(content))).rejects.toMatchObject({ code });
    expect(manager.getSnapshot()).toMatchObject({ status: "empty", isBusy: false });
  });

  test("rejects unsupported versions, unsafe settings and cut-off files", async () => {
    const { fileText } = await (await newVault()).exportFile();
    const envelope = parseVaultFile(fileText);
    const parameters = { ...envelope.kdf.parameters, memoryCost: 4_194_304 };
    const manager = new VaultManager();

    for (const [content, code] of [
      [JSON.stringify({ ...envelope, version: 99 }), "UNSUPPORTED_VERSION"],
      [
        JSON.stringify({ ...envelope, kdf: { ...envelope.kdf, parameters } }),
        "UNSAFE_KDF_PARAMETERS",
      ],
      [fileText.slice(0, -20), "INVALID_FILE"],
    ] as const) {
      await expect(manager.importFile(vaultFile(content))).rejects.toMatchObject({ code });
    }
  });

  test("detects damaged ciphertext when unlocking", async () => {
    const envelope = parseVaultFile((await (await newVault()).exportFile()).fileText);
    const first = envelope.ciphertext[0] === "A" ? "B" : "A";
    const damaged = { ...envelope, ciphertext: first + envelope.ciphertext.slice(1) };
    await expect(openVault(serializeEnvelope(damaged))).rejects.toMatchObject({
      code: "AUTHENTICATION_FAILED",
    });
  });

  test("rejects a correctly encrypted file with invalid content", async () => {
    const { kdf } = parseVaultFile((await (await newVault()).exportFile()).fileText);
    const key = await deriveVaultKey(PASSWORD, kdf);
    for (const [content, code] of [
      ["not json", "INVALID_PAYLOAD"],
      ['{"schemaVersion":1,"passwords":[{}],"creditCards":[]}', "INVALID_PAYLOAD"],
      ['{"schemaVersion":8,"passwords":[],"creditCards":[]}', "UNSUPPORTED_SCHEMA"],
    ] as const) {
      const envelope = await encryptPayload(key, new TextEncoder().encode(content));
      await expect(openVault(serializeEnvelope(envelope))).rejects.toMatchObject({ code });
    }
  });
});

describe("schema and migration", () => {
  const withPassword = (change: object) => ({
    ...createEmptyPayload(),
    passwords: [{ ...samplePassword(), ...change }],
  });
  const withCard = (change: object) => ({
    ...createEmptyPayload(),
    creditCards: [{ ...sampleCard(), ...change }],
  });

  test("accepts valid records", () => {
    expect(() => validatePayload(withPassword({}))).not.toThrow();
    expect(() => validatePayload(withCard({}))).not.toThrow();
  });

  test.each([
    ["a bad id", withPassword({ id: "1" })],
    ["a missing title", withPassword({ title: undefined })],
    ["an icon that is not an id", withPassword({ icon: "<svg>" })],
    ["an unknown field in the history", withPassword({ history: [{ password: "x", hint: "y" }] })],
    [
      "too many old passwords",
      withPassword({ history: Array(11).fill({ password: "x", replacedAt: NOW }) }),
    ],
    [
      "one id in the list and in the trash",
      (() => {
        const record = samplePassword();
        return {
          ...createEmptyPayload(),
          passwords: [record],
          deletedPasswords: [{ deletedAt: NOW, record }],
        };
      })(),
    ],
    ["a bad backup date", { ...createEmptyPayload(), lastBackupAt: "today" }],
    ["an empty tag", withPassword({ tags: [""] })],
    ["a tag that is too long", withCard({ tags: ["x".repeat(41)] })],
    ["a note without a title", { ...createEmptyPayload(), secureNotes: [{ content: "x" }] }],
    ["a missing icon", withPassword({ icon: undefined })],
    ["huge notes", withPassword({ notes: "x".repeat(20_001) })],
    ["a bad date", withPassword({ createdAt: "yesterday" })],
    ["a PIN", withCard({ pin: "1234" })],
    ["a wrong security code", withCard({ securityCode: "12" })],
    ["a color that is not a color", withCard({ color: "url(x)" })],
    ["month 13", withCard({ expiryMonth: 13 })],
    ["a card number with letters", withCard({ cardNumber: "4111x11111111111" })],
    ["duplicate ids", { ...createEmptyPayload(), passwords: Array(2).fill(samplePassword()) }],
  ])("rejects %s", (_name, payload) => {
    expect(() => validatePayload(payload)).toThrow(
      expect.objectContaining({ code: "INVALID_PAYLOAD" }),
    );
  });

  test("upgrades old payloads one version at a time", () => {
    const migrations = {
      1: (payload: object) => ({ ...payload, a: 1 }),
      2: (payload: object) => ({ ...payload, b: 2 }),
    };
    expect(migratePayload({ schemaVersion: 1 }, migrations, 3)).toEqual({
      schemaVersion: 3,
      a: 1,
      b: 2,
    });
    expect(() => migratePayload({ schemaVersion: 1 }, {}, 2)).toThrow();
  });
});

test("upgrades the real content of versions 1 to 4", () => {
  const { tags: _tags, ...three } = { ...samplePassword(), history: [] };
  const { icon, passwordChangedAt: _changed, history: _history, ...one } = three;
  const { color: _color, securityCode: _code, ...four } = sampleCard();
  const { tags: _cardTags, ...card } = four;
  const expected = {
    ...createEmptyPayload(),
    passwords: [{ ...three, icon, passwordChangedAt: one.updatedAt, tags: [] }],
    creditCards: [{ ...card, tags: [], color: "", securityCode: "" }],
  };

  const upgrade = (payload: object) => validatePayload(migratePayload(payload));
  const old = (schemaVersion: number, password: object) => ({
    schemaVersion,
    passwords: [password],
    creditCards: [card],
  });
  expect(upgrade(old(1, one))).toEqual(expected);
  expect(upgrade(old(2, { ...one, icon }))).toEqual(expected);
  expect(
    upgrade({
      ...old(3, three),
      deletedPasswords: [],
      deletedCards: [{ deletedAt: NOW, record: { ...card, id: crypto.randomUUID() } }],
      lastBackupAt: NOW,
    }),
  ).toMatchObject({ ...expected, deletedCards: [{ record: { tags: [], color: "" } }], lastBackupAt: NOW });
  const deleted = { deletedAt: NOW, record: { ...four, id: crypto.randomUUID() } };
  expect(
    upgrade({
      ...createEmptyPayload(),
      schemaVersion: 4,
      creditCards: [four],
      deletedCards: [deleted],
    }),
  ).toMatchObject({ creditCards: [{ color: "" }], deletedCards: [{ record: { color: "" } }] });
});

test("refuses a change that would make the vault too large to encrypt", async () => {
  const manager = await newVault();
  const big = (amount: number) =>
    Array.from({ length: amount }, () => ({ ...samplePassword(), notes: "x".repeat(20_000) }));
  manager.update((payload) => ({ ...payload, passwords: big(400) }));
  const before = manager.getSnapshot().payload;
  expect(() => manager.update((payload) => ({ ...payload, passwords: big(600) }))).toThrow(
    expect.objectContaining({ code: "PAYLOAD_TOO_LARGE" }),
  );
  expect(manager.getSnapshot().payload).toBe(before);
  // Without the check, the automatic lock would fail here and leave the vault open.
  await manager.lockKeepingDraft();
  expect(manager.getSnapshot()).toMatchObject({ status: "locked", hasDraft: true });
});

describe("saving", () => {
  test("saves in place and can be reopened", async () => {
    const disk = new FakeDiskFile((await (await newVault()).exportFile()).fileText);
    const manager = new VaultManager();
    await manager.importFile(disk.handle);
    await manager.unlock(PASSWORD);
    manager.update(addPassword(samplePassword()));
    expect(manager.getSnapshot()).toMatchObject({ isDirty: true, canSaveInPlace: true });

    await manager.save();
    await manager.save();
    expect(manager.getSnapshot().isDirty).toBe(false);
    expect((await openVault(disk.content)).getSnapshot().payload?.passwords).toHaveLength(1);
  });

  test("a failed save keeps the original file and the unsaved changes", async () => {
    const original = (await (await newVault()).exportFile()).fileText;
    const disk = new FakeDiskFile(original);
    const manager = new VaultManager();
    await manager.importFile(disk.handle);
    await manager.unlock(PASSWORD);
    manager.update(addPassword(samplePassword()));
    disk.failOnClose = true;

    await expect(manager.save()).rejects.toMatchObject({ code: "SAVE_FAILED" });
    expect(disk.content).toBe(original);
    expect(manager.getSnapshot()).toMatchObject({ status: "unlocked", isDirty: true });
    expect(manager.getSnapshot().payload?.passwords).toHaveLength(1);
  });

  test("does not overwrite a file that changed on disk", async () => {
    const disk = new FakeDiskFile((await (await newVault()).exportFile()).fileText);
    const manager = new VaultManager();
    await manager.importFile(disk.handle);
    await manager.unlock(PASSWORD);
    manager.update(addPassword(samplePassword()));
    disk.content = "written by another program";
    disk.lastModified = 500;

    await expect(manager.save()).rejects.toMatchObject({ code: "FILE_CHANGED" });
    expect(disk.content).toBe("written by another program");
  });

  test("changes made while saving stay unsaved", async () => {
    const disk = new FakeDiskFile();
    const manager = await newVault();
    disk.beforeClose = () => manager.update(addPassword(samplePassword()));
    await manager.saveAs(async () => disk.handle);
    expect(manager.getSnapshot().isDirty).toBe(true);
  });

  test("closing the save picker changes nothing", async () => {
    const manager = await newVault();
    expect(await manager.saveAs(async () => null)).toBe(false);
    expect(manager.getSnapshot()).toMatchObject({ isDirty: true, isBusy: false });
  });

  test("a download counts as saved only after confirmation", async () => {
    const manager = await newVault();
    await manager.exportFile();
    expect(manager.getSnapshot()).toMatchObject({ isDirty: true, pendingExportName: "my-vault.vault" });

    manager.confirmExport();
    expect(manager.getSnapshot()).toMatchObject({ isDirty: false, pendingExportName: null });
  });

  test("an invalid change is refused and changes nothing", async () => {
    const manager = await newVault();
    const before = manager.getSnapshot().payload;
    expect(() => manager.update(addPassword({ ...samplePassword(), id: "bad" }))).toThrow();
    expect(manager.getSnapshot().payload).toBe(before);
  });
});

describe("locking", () => {
  test("refuses to drop unsaved changes unless told to", async () => {
    const manager = await newVault();
    expect(() => manager.lock()).toThrow(expect.objectContaining({ code: "UNSAVED_CHANGES" }));
    expect(manager.getSnapshot().status).toBe("unlocked");

    manager.lock({ discardChanges: true });
    expect(manager.getSnapshot()).toMatchObject({ status: "empty", payload: null, isDirty: false });
    expect(() => manager.update((payload) => payload)).toThrow();
    await expect(manager.exportFile()).rejects.toMatchObject({ code: "WRONG_STATE" });
  });

  test("a saved vault can be unlocked again after locking", async () => {
    const manager = await newVault();
    manager.update(addPassword(samplePassword()));
    await manager.exportFile();
    manager.confirmExport();
    manager.lock();
    expect(manager.getSnapshot()).toMatchObject({ status: "locked", payload: null });

    await manager.unlock(PASSWORD);
    expect(manager.getSnapshot().payload?.passwords).toHaveLength(1);
  });

  test("cancels an unlock that is still running", async () => {
    const manager = new VaultManager();
    await manager.importFile(vaultFile((await (await newVault()).exportFile()).fileText));
    const unlocking = manager.unlock(PASSWORD);
    await expect(manager.unlock(PASSWORD)).rejects.toMatchObject({ code: "BUSY" });

    manager.lock();
    await expect(unlocking).rejects.toMatchObject({ code: "CANCELLED" });
    expect(manager.getSnapshot()).toMatchObject({ status: "locked", payload: null, isBusy: false });
  });
});
