/**
 * From a run to the ledger (ledger.ts): one record for every question that was written, the ones that failed included,
 * with the step and the reason, and every check with its model, its prompt and the words it ran on. What was kept is
 * then part of what new drafts are screened against.
 *
 * A run can be repeated: its replies are on file, and it comes to the same questions. Each then keeps the id it was
 * given the first time. Once a person has reviewed any of a run's questions, the run can no longer be written over:
 * what a review leaves to do is added to it (revise.ts), with `withMore` and `withNewWords`.
 */
import { checkQuestion, hasErrors, type CheckContext } from './checks';
import type { OwnQuestion, SlotRun } from './flow';
import { questionHash } from './hash';
import { newRecord, releaseBlockers } from './ledger';
import { WRITE_PROMPT } from './steps/write';
import type { Level } from '../../src/core/schema';
import type { BankRecord, SourceRef, Status, Tier } from './types';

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

/**
 * The spares that may be put in a round of a run: approved in the words they have, sound by today's house rules, and
 * not saying their own answer, which is a warning a person may wave through and no reason to swap one in. The run's own
 * come first. A category that has one here needs no new spare made for it (round.ts).
 */
export function usableSpares(run: { name: string; level: Level; tier: Tier }, records: readonly BankRecord[], checks: CheckContext): BankRecord[] {
  const sound = (r: BankRecord) => {
    const findings = checkQuestion({ question: r.question, level: r.level, ...(r.slot ? { form: r.slot.form } : {}), sources: r.sources, ...(r.asOf ? { asOf: r.asOf } : {}) }, checks);
    return !hasErrors(findings) && !findings.some((f) => f.code === 'answer-in-stem');
  };
  return records
    .filter((r) => r.status === 'spare' && r.slot && r.level === run.level && r.slot.tier === run.tier && releaseBlockers(r).length === 0 && sound(r))
    .sort((a, b) => Number(b.made.run === run.name) - Number(a.made.run === run.name) || a.id.localeCompare(b.id));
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

/** What the flow found out about a question, as its record keeps it. */
function found(run: SlotRun): Pick<BankRecord, 'checks' | 'reasons' | 'remarks' | 'before'> {
  const written = run.written!;
  return {
    checks: run.checks,
    reasons: { why: written.why, whyNot: written.whyNot, working: written.working, problem: written.problem },
    ...(run.remarks.length ? { remarks: run.remarks } : {}),
    ...(run.before ? { before: { question: run.before.question, doubts: run.before.doubts, fix: run.before.ruling.fix, reason: run.before.ruling.reason, checks: run.before.checks } } : {}),
  };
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
    ...found(run),
    ...(o.place ? { place: o.place } : {}),
  };
}

/** The ledger with more questions of a run that has been reviewed: what it had stays as it is, and each new one takes a new id. */
export function withMore(records: readonly BankRecord[], outcomes: readonly Outcome[], made: { run: string; writer: string; at: string }): BankRecord[] {
  const out = [...records];
  for (const o of outcomes) if (o.run.written) out.push(toRecord(out, o, made));
  return out;
}

/**
 * A question with the words a review asked for, as the flow left them: the same id, one revision up, its old words and
 * the review kept, and every check made on the new words. It waits for a person again. When a check did not pass, the
 * record says which and why.
 */
export function withNewWords(r: BankRecord, run: SlotRun): BankRecord {
  const { review, ended: _ended, before: _before, remarks: _remarks, ...rest } = r;
  const broken = run.findings.filter((f) => f.level === 'error').map((f) => f.message).join(' ');
  return {
    ...rest,
    rev: r.rev + 1,
    status: r.place ? 'placed' : 'spare',
    slot: { ...run.slot, id: r.slot?.id ?? run.slot.id },
    question: run.written!.draft.question,
    sources: sourcesOf(run),
    ...found(run),
    ...(run.ended ? { ended: { step: run.ended.stage, reason: run.ended.stage === 'style' && broken ? broken : run.ended.reason } } : {}),
    earlier: [...(r.earlier ?? []), { rev: r.rev, question: r.question, ...(review ? { review } : {}) }],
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
