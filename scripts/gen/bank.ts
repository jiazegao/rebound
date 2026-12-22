/**
 * From a run to the ledger (ledger.ts): one record for every question that was written, the ones that failed included,
 * with the step and the reason, and every check with its model, its prompt and the words it ran on. What was kept is
 * then part of what new drafts are screened against.
 *
 * A run can be repeated: its replies are on file, and it comes to the same questions. Each then keeps the id it was
 * given the first time. Once a person has reviewed any of a run's questions, the run can no longer be written over.
 */
import type { OwnQuestion, SlotRun } from './flow';
import { questionHash } from './hash';
import { newRecord } from './ledger';
import { WRITE_PROMPT } from './steps/write';
import type { BankRecord, SourceRef, Status } from './types';

/** What became of one written question of a run. */
export interface Outcome {
  run: SlotRun;
  status: Extract<Status, 'placed' | 'spare' | 'rejected'>;
  place?: { round: string; slot: string };
}

/** Records that stand for a question of ours: a rejected draft may be wrong, and blocks no new one. */
const KEPT: ReadonlySet<Status> = new Set<Status>(['spare', 'placed', 'approved', 'released', 'retired']);

/** The questions we have, for a flow to screen its drafts against. `except` names a run that is being repeated: it must not meet its own questions. */
export function ownQuestions(records: readonly BankRecord[], except?: string): OwnQuestion[] {
  return records.filter((r) => KEPT.has(r.status) && r.made.run !== except).map((r) => ({ id: r.id, question: r.question, ...(r.slot ? { topic: r.slot.topic } : {}) }));
}

/** The news items questions have been written from, whatever became of them. */
export function usedNews(records: readonly BankRecord[], except?: string): Set<string> {
  return new Set(records.filter((r) => r.made.run !== except).flatMap((r) => (r.slot?.newsId ? [r.slot.newsId] : [])));
}

/** The pages a question rests on: an Energy question's news item, and what the source check cited, or else the second look. */
export function sourcesOf(run: SlotRun): SourceRef[] {
  const cited = run.source?.verdict === 'supported' && run.source.sources.length ? run.source.sources : (run.ruling?.sources ?? []);
  const all = [...(run.written?.draft.sources ?? []), ...cited];
  return [...new Map(all.map((s) => [`${s.url}\n${s.quote ?? ''}`, s])).values()];
}

function toRecord(records: readonly BankRecord[], o: Outcome, made: { run: string; writer: string; at: string }): BankRecord {
  const { run } = o;
  const written = run.written!;
  const record = newRecord(records, {
    level: run.slot.level,
    slot: run.slot,
    ...(run.chosen ? { idea: run.chosen } : {}),
    question: written.draft.question,
    sources: sourcesOf(run),
    ...(written.draft.asOf ? { asOf: written.draft.asOf } : {}),
    made: { run: made.run, at: made.at, by: made.writer, prompt: WRITE_PROMPT },
  });
  return {
    ...record,
    status: o.status,
    ...(o.status === 'rejected' ? { ended: { step: run.ended?.stage ?? 'assembly', reason: run.ended?.reason ?? 'Not needed.' } } : {}),
    checks: run.checks,
    reasons: { why: written.why, whyNot: written.whyNot, working: written.working, problem: written.problem },
    ...(run.remarks.length ? { remarks: run.remarks } : {}),
    ...(run.before ? { before: { question: run.before.question, doubts: run.before.doubts, fix: run.before.ruling.fix, reason: run.before.ruling.reason, checks: run.before.checks } } : {}),
    ...(o.place ? { place: o.place } : {}),
  };
}

/**
 * The ledger with a run's questions in it. Outcomes with nothing written are left out: an idea that came to nothing is
 * in the run's replies. A question the run wrote before, for the same slot and in the same words, keeps its id; one it
 * no longer comes to stays in the ledger as rejected, since its number is taken for good.
 */
export function withRun(records: readonly BankRecord[], outcomes: readonly Outcome[], made: { run: string; writer: string; at: string }): BankRecord[] {
  const earlier = records.filter((r) => r.made.run === made.run);
  const touched = earlier.find((r) => r.review || r.released.length || r.status === 'approved' || r.status === 'released' || r.status === 'retired');
  if (touched) throw new Error(`The run "${made.run}" has been reviewed (${touched.id}), so its records are not written over. Use another name for a new run.`);
  const out = records.filter((r) => r.made.run !== made.run);
  const key = (slot: string | undefined, hash: string) => `${slot}/${hash}`;
  // In id order: should a slot have been given the very same words twice, the first of them keeps the first id.
  const known = new Map<string, BankRecord[]>();
  for (const r of [...earlier].sort((a, b) => a.id.localeCompare(b.id))) {
    const k = key(r.slot?.id, questionHash(r.question));
    known.set(k, [...(known.get(k) ?? []), r]);
  }
  // Every number this run ever took counts as taken while new ones are given out.
  const taken = [...records];
  for (const o of outcomes) {
    if (!o.run.written) continue;
    const record = toRecord(taken, o, made);
    const same = known.get(key(o.run.slot.id, questionHash(record.question)))?.shift();
    if (same) {
      out.push({ ...record, id: same.id, made: same.made });
    } else {
      out.push(record);
      taken.push(record);
    }
  }
  for (const r of [...known.values()].flat()) out.push({ ...r, status: 'rejected', place: undefined, ended: { step: 'repeat', reason: 'The run was repeated and did not come to this question again.' } });
  return out;
}
