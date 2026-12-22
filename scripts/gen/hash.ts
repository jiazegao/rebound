/**
 * The fingerprint of a question's words, which every check records. It stands apart from the ledger so that the flow
 * can use it without fixing where the bank folder is.
 */
import { createHash } from 'node:crypto';
import { LETTERS } from '../../src/core/schema';
import type { QuestionText } from './types';

const squeeze = (s: string) => s.replace(/\s+/g, ' ').trim();

/**
 * A short fingerprint of the words a player hears and is judged against: the stem, the choices, the answer
 * and its ACCEPT and DO NOT ACCEPT lists. Every check records it, so a check made on other words is known
 * to be out of date. Notes and spacing do not change it; any change of wording does.
 */
export function questionHash(q: QuestionText): string {
  const parts = [
    squeeze(q.stem),
    q.format === 'multiple_choice' ? LETTERS.map((l) => squeeze(q.choices?.[l] ?? '')) : null,
    squeeze(q.answer),
    q.format === 'multiple_choice' ? (q.answerLetter ?? null) : null,
    q.accept.map(squeeze),
    q.reject.map(squeeze),
  ];
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 16);
}
