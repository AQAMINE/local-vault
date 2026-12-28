import { MAX_FILE_BYTES } from "./vault-parser";
import { VaultError } from "./vault.types";

declare global {
  interface Window {
    /** Only in browsers with the File System Access API, such as Chrome and Edge. */
    showOpenFilePicker?: (options?: object) => Promise<FileSystemFileHandle[]>;
    showSaveFilePicker?: (options?: object) => Promise<FileSystemFileHandle>;
  }
}

const FILE_TYPES = [
  { description: "Encrypted vault", accept: { "application/octet-stream": [".vault"] } },
];

export const canEditInPlace = () =>
  window.showOpenFilePicker !== undefined && window.showSaveFilePicker !== undefined;

/** Closing the picker is a normal choice, so it returns null instead of failing. */
async function ignoreCancel<T>(pick: Promise<T>): Promise<T | null> {
  try {
    return await pick;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return null;
    throw error;
  }
}

export async function pickVaultToOpen(): Promise<FileSystemFileHandle | null> {
  if (!window.showOpenFilePicker) return null;
  const handles = await ignoreCancel(window.showOpenFilePicker({ types: FILE_TYPES }));
  return handles?.[0] ?? null;
}

export async function pickWhereToSave(fileName: string): Promise<FileSystemFileHandle | null> {
  if (!window.showSaveFilePicker) return null;
  return ignoreCancel(window.showSaveFilePicker({ suggestedName: fileName, types: FILE_TYPES }));
}

export async function readFileText(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new VaultError("FILE_TOO_LARGE");
  return file.text();
}

/**
 * The browser writes to a temporary file (encrypted, like everything we write)
 * and replaces the original only when close() succeeds. Returns the new
 * modification time after reading the file back.
 */
export async function writeToHandle(
  handle: FileSystemFileHandle,
  fileText: string,
  expectedLastModified: number | null,
): Promise<number> {
  if (expectedLastModified !== null) {
    const current = await handle.getFile();
    if (current.lastModified !== expectedLastModified) throw new VaultError("FILE_CHANGED");
  }

  const writable = await handle.createWritable();
  try {
    await writable.write(fileText);
    await writable.close();
  } catch (error) {
    await writable.abort().catch(() => undefined);
    throw error;
  }

  const written = await handle.getFile();
  if ((await written.text()) !== fileText) throw new VaultError("SAVE_FAILED");
  return written.lastModified;
}

export function downloadFile(fileText: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([fileText], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
