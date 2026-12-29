import { isWeakPassword } from "../../core/security/password-strength";
import type { PasswordRecord } from "../../core/vault/vault.types";

export type Problem = "weak" | "reused" | "old";

export interface HealthItem {
  readonly id: string;
  readonly problems: readonly Problem[];
  /** The titles of the other records with the same password. */
  readonly sharedWith: readonly string[];
}

export const OLD_AFTER_DAYS = 365;

const OLD_AFTER_MS = OLD_AFTER_DAYS * 24 * 60 * 60 * 1000;
const PRIORITY: Record<Problem, number> = { weak: 4, reused: 3, old: 1 };

/** Work for at most this long, then let the page react. */
const SLICE_MS = 12;

const priority = ({ problems }: HealthItem) =>
  problems.reduce((sum, problem) => sum + PRIORITY[problem], 0);

/**
 * Finds the passwords to change, the most urgent first. The result holds no
 * password. Returns null if the signal stops it.
 */
export async function checkPasswordHealth(
  records: readonly PasswordRecord[],
  signal: AbortSignal,
  now: number = Date.now(),
): Promise<HealthItem[] | null> {
  const byPassword = new Map<string, PasswordRecord[]>();
  for (const record of records) {
    const same = byPassword.get(record.password);
    if (same) same.push(record);
    else byPassword.set(record.password, [record]);
  }
  const items: HealthItem[] = [];
  let sliceStart = performance.now();

  for (const record of records) {
    if (performance.now() - sliceStart > SLICE_MS) {
      await new Promise((resolve) => setTimeout(resolve));
      if (signal.aborted) return null;
      sliceStart = performance.now();
    }
    const sharedWith = byPassword
      .get(record.password)!
      .filter((other) => other !== record)
      .map(({ title }) => title);
    const problems: Problem[] = [];
    if (isWeakPassword(record.password)) problems.push("weak");
    if (sharedWith.length > 0) problems.push("reused");
    if (now - Date.parse(record.passwordChangedAt) > OLD_AFTER_MS) problems.push("old");
    if (problems.length > 0) items.push({ id: record.id, problems, sharedWith });
  }
  return items.sort((a, b) => priority(b) - priority(a));
}
