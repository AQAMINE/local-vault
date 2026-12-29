import { MAX_RECORDS } from "./vault-schema";
import type { Deleted, VaultPayload } from "./vault.types";

type Change = (payload: VaultPayload) => VaultPayload;

/** Deleted records are kept this long, then dropped when the vault is opened. */
export const TRASH_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

interface Lists<T> {
  readonly kept: readonly T[];
  readonly deleted: readonly Deleted<T>[];
}

function moveToTrash<T extends { readonly id: string }>(lists: Lists<T>, id: string): Lists<T> {
  const record = lists.kept.find((one) => one.id === id);
  if (!record) return lists;
  return {
    kept: lists.kept.filter((one) => one !== record),
    deleted: [{ deletedAt: new Date().toISOString(), record }, ...lists.deleted].slice(
      0,
      MAX_RECORDS,
    ),
  };
}

function moveBack<T extends { readonly id: string }>(lists: Lists<T>, id: string): Lists<T> {
  const found = lists.deleted.find(({ record }) => record.id === id);
  if (!found) return lists;
  return {
    kept: [...lists.kept, found.record],
    deleted: lists.deleted.filter((one) => one !== found),
  };
}

type Move = <T extends { readonly id: string }>(lists: Lists<T>, id: string) => Lists<T>;

function applyMove(move: Move, id: string): Change {
  return (payload) => {
    const passwords = move({ kept: payload.passwords, deleted: payload.deletedPasswords }, id);
    const cards = move({ kept: payload.creditCards, deleted: payload.deletedCards }, id);
    const notes = move({ kept: payload.secureNotes, deleted: payload.deletedNotes }, id);
    return {
      ...payload,
      passwords: passwords.kept,
      deletedPasswords: passwords.deleted,
      creditCards: cards.kept,
      deletedCards: cards.deleted,
      secureNotes: notes.kept,
      deletedNotes: notes.deleted,
    };
  };
}

/** Works for every kind of record, because their ids are random and never shared. */
export const deleteRecord = (id: string): Change => applyMove(moveToTrash, id);

export const restoreRecord = (id: string): Change => applyMove(moveBack, id);

function keepDeleted(isKept: (deleted: Deleted<{ readonly id: string }>) => boolean): Change {
  return (payload) => ({
    ...payload,
    deletedPasswords: payload.deletedPasswords.filter(isKept),
    deletedCards: payload.deletedCards.filter(isKept),
    deletedNotes: payload.deletedNotes.filter(isKept),
  });
}

export const deleteForever = (id: string): Change => keepDeleted(({ record }) => record.id !== id);

export const emptyTrash: Change = keepDeleted(() => false);

export function daysLeft(deletedAt: string, now: number = Date.now()): number {
  return Math.ceil((Date.parse(deletedAt) + TRASH_DAYS * DAY_MS - now) / DAY_MS);
}

export const removeExpired: Change = (payload) =>
  keepDeleted(({ deletedAt }) => daysLeft(deletedAt) > 0)(payload);
