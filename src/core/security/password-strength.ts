import { type ZxcvbnResult, ZxcvbnFactory } from "@zxcvbn-ts/core";
import { adjacencyGraphs, dictionary } from "@zxcvbn-ts/language-common";

export const MIN_MASTER_PASSWORD_CHARS = 12;

/** Needs more than 10,000,000,000 guesses: enough only because Argon2id makes each one slow. */
const STRONG_SCORE = 4;

/** Websites can limit the number of guesses, so their passwords need a little less. */
const ACCEPTABLE_SCORE = 3;

/** Words that an attacker would try first against this application. */
const OBVIOUS_WORDS = ["local", "vault", "master"];

const ADVICE: Partial<Record<string, string>> = {
  common: "This is one of the most common passwords.",
  similarToCommon: "This is too close to a common password.",
  userInputs: "This is too close to the name of this application.",
  straightRow: "Rows of keys are easy to guess.",
  keyPattern: "Keyboard patterns are easy to guess.",
  simpleRepeat: "Repeated characters are easy to guess.",
  extendedRepeat: "Repeated words are easy to guess.",
  sequences: "Sequences like abc or 1234 are easy to guess.",
  recentYears: "Years are easy to guess.",
  dates: "Dates are easy to guess.",
};

export interface MasterPasswordCheck {
  readonly isLongEnough: boolean;
  /** From 0 (guessed at once) to 4 (strong). */
  readonly score: number;
  readonly isStrong: boolean;
  /** Fixed text, so it never contains a part of the password. */
  readonly advice: string;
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
    advice: ADVICE[feedback.warning ?? ""] ?? "Use four or more words that do not belong together.",
  };
}

/** For the passwords of websites. */
export const isWeakPassword = (password: string): boolean =>
  estimate(password).score < ACCEPTABLE_SCORE;
