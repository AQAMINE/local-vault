// Without characters that look alike: I, O, l, o, 0 and 1.
const LETTERS_AND_DIGITS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789"];
const SYMBOLS = "!#$%&*+-=?@^_";

export const GENERATED_LENGTHS = [16, 20, 32] as const;

/** Every index is equally likely, because values that would favor some are thrown away. */
function randomIndex(size: number): number {
  const limit = 256 - (256 % size);
  const byte = new Uint8Array(1);
  do crypto.getRandomValues(byte);
  while (byte[0]! >= limit);
  return byte[0]! % size;
}

/** The result has at least one character of each kind, as many websites ask for. */
export function generatePassword(length: number, hasSymbols: boolean): string {
  const kinds = hasSymbols ? [...LETTERS_AND_DIGITS, SYMBOLS] : LETTERS_AND_DIGITS;
  const alphabet = kinds.join("");
  if (length < kinds.length) throw new RangeError("The password is too short.");
  for (;;) {
    const password = Array.from({ length }, () => alphabet[randomIndex(alphabet.length)]);
    // Trying again keeps every valid password equally likely.
    if (kinds.every((kind) => password.some((char) => kind.includes(char!)))) {
      return password.join("");
    }
  }
}
