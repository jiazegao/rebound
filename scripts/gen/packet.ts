/**
 * A round as a file: an NSB-JSON packet (docs/NSB-JSON.md) that Rebound's Team → Packets page can take, and the page
 * a person reviews it on (review.ts).
 *
 * Every question carries its bank id, its sources and who reviewed it under `x-rebound`, the prefix NSB-JSON keeps
 * for a program's own fields. The rounds are called "Rebound practice rounds in NSB format": they never carry the
 * National Science Bowl's name as if they were official, and until a person has signed a round off, it says so.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { toQuestionSetDoc, type QuestionSetDoc } from '../../src/core/nsbjson';
import { SUBJECT_LABELS, type Question, type QuestionPair, type QuestionSet } from '../../src/core/schema';
import { answerLine } from '../../src/core/studio';
import { loadLabs } from './labs';
import { releaseBlockers } from './ledger';
import { loadLibrary } from './library';
import { loadProfile } from './profile';
import { reviewPage } from './review';
import type { RunPlan } from './round';
import type { BankRecord } from './types';

export const PACKET_LICENSE = 'Private to the team. Do not redistribute.';
/**
 * What each question says of itself, before and after a person has approved it. It says who did what: the person who
 * reviewed the first rounds read them for their wording and took the facts on trust, so "checked by a person" would
 * have claimed too much. Say more only when someone has checked the facts.
 */
export const CREDIT = {
  approved: 'Rebound original: written and fact-checked by AI, with its wording reviewed by a person. Not an official National Science Bowl question.',
  waiting: 'Rebound original: written and fact-checked by AI, and NOT yet reviewed by a person. Not an official National Science Bowl question.',
} as const;

/** Whether every check and a person have passed a question as it stands. */
const ready = (record: BankRecord) => releaseBlockers(record).length === 0;

/** The records of one round of a run, in reading order. */
export function roundRecords(records: readonly BankRecord[], round: string): BankRecord[] {
  return records.filter((r) => r.place?.round === round && r.status !== 'rejected').sort((a, b) => a.place!.slot.slice(1).localeCompare(b.place!.slot.slice(1)) || b.place!.slot.localeCompare(a.place!.slot));
}

/** One round as a question set. A pair whose toss-up is missing is left out, since a bonus cannot be played alone. */
export function roundSet(records: readonly BankRecord[], round: string, label: string): QuestionSet {
  const mine = roundRecords(records, round);
  const setId = `rebound-${round}`;
  const roundId = `${setId}-r01`;
  const approved = mine.length > 0 && mine.every(ready);
  const question = (r: BankRecord, number: number): Question => {
    const { kind, subject, format, stem, choices, answer, answerLetter, accept, reject, notes } = r.question;
    return {
      id: `${roundId}-${kind === 'tossup' ? 't' : 'b'}${String(number).padStart(2, '0')}`,
      kind,
      number,
      subject,
      sourceCategory: SUBJECT_LABELS[subject].toUpperCase(),
      format,
      stem,
      ...(choices ? { choices } : {}),
      answer,
      ...(answerLetter ? { answerLetter } : {}),
      accept,
      reject,
      answerRaw: answerLine(r.question),
      ...(notes?.length ? { notes } : {}),
      source: { provider: 'rebound', setId, roundId, credit: ready(r) ? CREDIT.approved : CREDIT.waiting },
      ...(r.slot ? { topic: r.slot.topic } : {}),
      ...{ 'x-rebound': { id: r.id, rev: r.rev, status: ready(r) ? 'approved' : 'waiting for a person', ...(r.asOf ? { asOf: r.asOf } : {}), sources: r.sources.map(({ title, url, published }) => ({ title, url, ...(published ? { published } : {}) })), ...(r.review && ready(r) ? { reviewer: r.review.by } : {}) } },
    };
  };
  const at = (slot: string) => mine.find((r) => r.place!.slot === slot);
  const numbers = [...new Set(mine.map((r) => r.place!.slot.slice(1)))].sort();
  const pairs = numbers.flatMap((n): QuestionPair[] => {
    const tossup = at(`t${n}`);
    const bonus = at(`b${n}`);
    return tossup ? [{ number: Number(n), tossup: question(tossup, Number(n)), ...(bonus ? { bonus: question(bonus, Number(n)) } : {}) }] : [];
  });
  return {
    id: setId,
    provider: 'rebound',
    level: mine[0]?.level ?? 'HS',
    title: `Rebound practice round in NSB format, ${label}${approved ? '' : ' (waiting for review)'}`,
    credit: approved ? CREDIT.approved : CREDIT.waiting,
    license: PACKET_LICENSE,
    rounds: [{ id: roundId, label, order: 1, pairs }],
  };
}

export function roundPacket(records: readonly BankRecord[], round: string, label: string, exportedAt?: string): QuestionSetDoc {
  return toQuestionSetDoc(roundSet(records, round, label), exportedAt ? { exportedAt } : {});
}

/** A run's questions as a page has them: its rounds in reading order, then the spares, for a person to fall back on. */
export function runGroups(plan: Pick<RunPlan, 'name' | 'rounds'>, records: readonly BankRecord[]): Array<{ label: string; records: BankRecord[] }> {
  return [...plan.rounds.map(({ round }) => ({ label: `Round ${round}`, records: roundRecords(records, `${plan.name}-${round}`) })), { label: 'Spares', records: records.filter((r) => r.status === 'spare' && r.made.run === plan.name) }];
}

/** Those a person has still to read. One that waits for a change waits for revise.ts, not for the person. */
export const undecided = <T extends { records: readonly BankRecord[] }>(groups: readonly T[]) => groups.map((g) => ({ ...g, records: g.records.filter((r) => !r.review || r.review.decision === 'unsure') }));

/**
 * Write a run's packets and its review page into a folder, from the whole ledger. Each time the run has been put right
 * after a review, a further page holds only what no person has decided yet: review-2.html, then review-3.html in its
 * place, so that there is only ever one to open. Returns the page a person should open, or null when nothing is left to
 * read. That is the whole page for as long as nobody has decided anything, whatever has been changed before they do.
 */
export function writeRounds(dir: string, plan: Pick<RunPlan, 'name' | 'rounds' | 'revisions'>, records: readonly BankRecord[]): string | null {
  mkdirSync(dir, { recursive: true });
  const rounds = plan.rounds.map(({ round }) => ({ id: `${plan.name}-${round}`, label: `Round ${round}` }));
  for (const { id, label } of rounds) writeFileSync(path.join(dir, `${id}.nsb.json`), `${JSON.stringify(roundPacket(records, id, rounds.length === 1 ? plan.name : `${plan.name}, ${label.toLowerCase()}`), null, 1)}\n`);
  const library = new Map(loadLibrary().map((x) => [x.question.id, x.question]));
  const groups = runGroups(plan, records);
  const page = (name: string, some: typeof groups, title?: string) => reviewPage(name, some, (id) => library.get(id), { profile: loadProfile(), labs: loadLabs() }, title);
  writeFileSync(path.join(dir, 'review.html'), page(plan.name, groups));
  const n = 1 + (plan.revisions?.length ?? 0);
  const open = undecided(groups);
  const size = (some: typeof groups) => some.reduce((a, g) => a + g.records.length, 0);
  const count = size(open);
  for (const old of readdirSync(dir).filter((f) => /^review-\d+\.html$/.test(f))) rmSync(path.join(dir, old));
  if (count === 0) return null;
  if (n === 1 || count === size(groups)) return 'review.html';
  const name = `${plan.name}-review-${n}`;
  // A first review has one of these pages too, when approved spares from another run stand in the round.
  const begun = groups.some((g) => g.records.some((r) => r.review && r.made.run === plan.name));
  writeFileSync(path.join(dir, `review-${n}.html`), page(name, open, `${plan.name}: ${count} question${count === 1 ? '' : 's'} to read${begun ? ' again' : ''}`));
  return `review-${n}.html`;
}
