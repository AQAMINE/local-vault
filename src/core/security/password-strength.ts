import { type ZxcvbnResult, ZxcvbnFactory } from "@zxcvbn-ts/core";
import { adjacencyGraphs, dictionary } from "@zxcvbn-ts/language-common";

export const MIN_MASTER_PASSWORD_CHARS = 12;

/** Needs more than 10,000,000,000 guesses: enough only because Argon2id makes each one slow. */
const STRONG_SCORE = 4;

/** Websites can limit the number of guesses, so their passwords need a little less. */
const ACCEPTABLE_SCORE = 3;

/** Words that an attacker would try first against this application. */
const OBVIOUS_WORDS = ["local", "vault", "master"];

const ADVICE = [
  "common",
  "similarToCommon",
  "userInputs",
  "straightRow",
  "keyPattern",
  "simpleRepeat",
  "extendedRepeat",
  "sequences",
  "recentYears",
  "dates",
] as const;

/** A code, so it never contains a part of the password. The texts are in src/i18n. */
export type PasswordAdvice = (typeof ADVICE)[number] | "general";

export interface MasterPasswordCheck {
  readonly isLongEnough: boolean;
  /** From 0 (guessed at once) to 4 (strong). */
  readonly score: number;
  readonly isStrong: boolean;
  readonly advice: PasswordAdvice;
}

let estimator: ZxcvbnFactory | null = null;

function estimate(password: string): ZxcvbnResult {
  // Building the word lists takes a moment, so it waits until they are needed.
  estimator ??= new ZxcvbnFactory({ graphs: adjacencyGraphs, dictionary });
  const result = estimator.check(password, OBVIOUS_WORDS);
  // The estimator remembers the last password it checked. Make it forget.
  estimator.check("", OBVIOUS_WORDS);
  return result;
}

/** Everything happens on this computer: the word lists are part of the application. */
export function checkMasterPassword(password: string): MasterPasswordCheck {
  const isLongEnough = password.length >= MIN_MASTER_PASSWORD_CHARS;
  const { score, feedback } = estimate(password);
  return {
    isLongEnough,
    score,
    isStrong: isLongEnough && score >= STRONG_SCORE,
    advice: ADVICE.find((code) => code === feedback.warning) ?? "general",
  };
}

/** For the passwords of websites. */
export const isWeakPassword = (password: string): boolean =>
  estimate(password).score < ACCEPTABLE_SCORE;
