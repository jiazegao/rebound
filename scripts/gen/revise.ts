/**
 * After a review (plan step 10): puts right what a person changed or rejected, and leaves them only the new to read.
 *
 *   npx tsx scripts/gen/revise.ts --name hs-late-1 --dry           (what there is to do: free)
 *   npx tsx scripts/gen/revise.ts --name hs-late-1 [--budget 10]   (npm run gen:revise -- --name …: paid)
 *   … --without rb-hs-000123,rb-hs-000124                          (leave these spares in the bank, with --dry or without it)
 *
 *  1. **Changes.** A question whose new words a person typed takes them as they are. Where they left a note instead,
 *     the writer makes the change. Either way the new words go through every check, as a new question would: a check
 *     counts only for the words it ran on. One that does not pass is not thrown away. It keeps its place and goes back
 *     to the person with the reason.
 *  2. **Places.** A place whose question was rejected takes an approved spare that fits, or else a question written for
 *     it. The other spares are held against the run's rounds as well, all rounds at once, and one is swapped in where
 *     they then break fewer of a round's rules (assemble.ts), such as toss-ups harder than DOE's. Only questions a
 *     person has approved move this way, and never one they have just asked to have changed.
 *  3. The ledger, the packets, and a further review page with only what no person has decided yet.
 *
 * A changed question keeps its id and goes up a revision, with its old words and the review in its record. Every reply
 * is kept, so a revision that was stopped goes on from where it was. The steps after it are the review's own: the
 * person's decisions are read back, and if they change or reject something more, this runs again.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS, type Letter } from '../../src/core/schema';
import { doeReference, fits, numbersIn, swapSpares, type Candidate, type InHand, type Reference, type RoundFinding } from './assemble';
import { ownQuestions, usableSpares, withMore, withNewWords, type Outcome } from './bank';
import { checkQuestion } from './checks';
import { makeDrafts, type FlowContext, type SlotRun } from './flow';
import { BANK_DIR, LEDGER_FILE, readLedger, writeLedger } from './ledger';
import { loadLibrary } from './library';
import { Spend, type ModelApi } from './llm';
import { loadNews } from './news';
import { writeRounds } from './packet';
import { editedDraft } from './review';
import { fillRound, MODELS, ratingByKind, sender, SPOT_SHARE, stageTotals, type Pass, type RunPlan, type Tools } from './round';
import { loadSources } from './sources';
import { contentWords, isNumericAnswer, isWorkedOut } from './text';
import type { Judgment } from './steps/judge';
import type { Written } from './steps/write';
import { limitOf, purseOf, seeded, seedOf, SPEND_FILE, trial } from './trials/common';
import { trialContext } from './trials/writers';
import type { BankRecord, Idea, NewsItem, QuestionText, Slot } from './types';
import { everyModel } from './workspace';

const live = (r: BankRecord) => r.status !== 'rejected' && r.status !== 'retired';
const roundId = (plan: Pick<RunPlan, 'name'>, round: number) => `${plan.name}-${round}`;

/** The questions of a run a person wants changed, those it took over from another run's spares among them. */
export function changesAsked(plan: Pick<RunPlan, 'name' | 'rounds'>, records: readonly BankRecord[]): BankRecord[] {
  const rounds = new Set(plan.rounds.map((r) => roundId(plan, r.round)));
  return records.filter((r) => live(r) && r.review?.decision === 'change' && (r.made.run === plan.name || (r.place && rounds.has(r.place.round))));
}

/** A question of the ledger as the assembly takes it, named by its bank id. `slotId` is the slot of the round it stands in. */
export function candidateOf(r: BankRecord, context: Pick<Tools['context'], 'byId'>, news: ReadonlyMap<string, NewsItem>, slotId: string): Candidate {
  const slot: Slot = { ...r.slot!, id: slotId };
  const judgment = r.checks.original?.details as Partial<Judgment> | undefined;
  const match = judgment?.relation === 'template' && judgment.match ? context.byId.get(judgment.match) : undefined;
  return {
    id: r.id,
    slot,
    draft: { question: r.question, level: r.level, tier: slot.tier, form: slot.form },
    rating: (r.checks.difficulty?.details as { score?: number } | undefined)?.score ?? null,
    area: (slot.newsId && news.get(slot.newsId)?.area) || slot.topic,
    ...(match ? { template: { id: judgment!.match!, stem: match.stem } } : {}),
  };
}

/* ------------------------------------------------------------------ */
/* 1. The changes                                                      */
/* ------------------------------------------------------------------ */

/** Whether a note asks for a short-answer question to be made multiple choice. */
export const asksForChoices = (note: string) => /multiple[- ]choice|\bMCQ?\b/i.test(note);

/** The key letter a round's multiple-choice questions use least, for one that becomes multiple choice. */
function leastUsed(records: readonly BankRecord[], round: string | undefined): Letter {
  const n = (l: Letter) => records.filter((r) => live(r) && r.place && r.place.round === round && r.question.answerLetter === l).length;
  return [...LETTERS].sort((a, b) => n(a) - n(b))[0]!;
}

const sameChoices = (a: QuestionText, b: QuestionText) => a.format === 'multiple_choice' && b.format === 'multiple_choice' && LETTERS.every((l) => a.choices?.[l] === b.choices?.[l]);

/** Whether what the writer said of a question still explains it in its new words: the same numbers, and the same answer or mostly the same stem. */
function stillExplained(before: QuestionText, after: QuestionText): boolean {
  if (numbersIn(before.stem) !== numbersIn(after.stem)) return false;
  if (before.answer === after.answer) return true;
  const had = new Set(contentWords(before.stem));
  return !isNumericAnswer(after) && contentWords(after.stem).filter((w) => had.has(w)).length >= had.size / 2;
}

/** What the flow is given for each change: the question in its new words, or the question and the note for the writer. */
export function changeSlots(asked: readonly BankRecord[], records: readonly BankRecord[]) {
  const slots: Slot[] = [];
  const given = new Map<string, Written>();
  const change = new Map<string, { question: QuestionText; note: string }>();
  const start = new Map<string, Idea>();
  for (const r of asked) {
    const { letter: _letter, ...bare } = r.slot!;
    const { edit, note } = r.review!;
    if (edit) {
      const draft = editedDraft(r, edit);
      const { answerLetter } = draft.question;
      slots.push({ ...bare, id: r.id, form: draft.form!, ...(answerLetter ? { letter: answerLetter } : {}) });
      const said = stillExplained(r.question, draft.question) ? r.reasons : undefined;
      given.set(r.id, { draft, why: said?.why ?? '', whyNot: sameChoices(draft.question, r.question) ? (said?.whyNot ?? []) : [], working: said?.working ?? '', timeTied: false, problem: '' });
    } else {
      const choices = bare.form === 'multiple_choice' || (bare.form === 'short_answer' && asksForChoices(note ?? ''));
      slots.push({ ...bare, id: r.id, form: choices ? 'multiple_choice' : bare.form, ...(choices ? { letter: r.question.answerLetter ?? leastUsed(records, r.place?.round) } : {}) });
      change.set(r.id, { question: r.question, note: note ?? '' });
      start.set(r.id, r.idea ?? { answer: r.question.answer, fact: r.reasons?.why ?? r.question.stem, cue: 'As the question has it.' });
    }
  }
  return { slots, given, change, start };
}

/* ------------------------------------------------------------------ */
/* 2. The places                                                       */
/* ------------------------------------------------------------------ */

/** A question that went into a place, and the one that left it, by their ids. */
export interface Move {
  slot: string;
  in: string;
  out: string | null;
  /** Written for the place, and not a spare. */
  written: boolean;
}

/** The answers a round's lost questions had, by slot: the writer is told that they are used up. */
function lostAnswers(plan: RunPlan, round: number, records: readonly BankRecord[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const r of records) {
    if (r.status !== 'rejected') continue;
    const slot = r.place?.round === roundId(plan, round) ? `${round}${r.place.slot}` : r.made.run === plan.name ? r.slot?.id : undefined;
    if (slot) out.set(slot, [...(out.get(slot) ?? []), r.question.answer]);
  }
  return out;
}

/** A run's rounds as the ledger has them, with the approved spares put in where a place is empty or the rounds gain by it. */
function settle(plan: RunPlan, records: readonly BankRecord[], changed: ReadonlySet<string>, tools: Pick<Tools, 'context' | 'reference'>, news: ReadonlyMap<string, NewsItem>, without: ReadonlySet<string>) {
  const { context, reference } = tools;
  const hands = plan.rounds.map(({ round, slots }): InHand & { round: number } => {
    const here = records.filter((r) => live(r) && r.place?.round === roundId(plan, round));
    return { round, slots, placed: new Map(here.map((r) => [`${round}${r.place!.slot}`, { ...candidateOf(r, context, news, `${round}${r.place!.slot}`), ...(changed.has(r.id) ? { fixed: true as const } : {}) }])) };
  });
  const spares = usableSpares(plan, records, context.checks).filter((r) => !without.has(r.id)).map((r) => candidateOf(r, context, news, r.id));
  for (const { slots, placed } of hands) {
    for (const slot of slots) {
      const spare = placed.has(slot.id) ? undefined : spares.find((c) => fits(c, slot));
      if (!spare) continue;
      placed.set(slot.id, spare);
      spares.splice(spares.indexOf(spare), 1);
    }
  }
  const rounds = new Set(hands.map((h) => roundId(plan, h.round)));
  const outside = records.filter((r) => live(r) && r.place && !rounds.has(r.place.round)).map((r) => r.question);
  const findings = swapSpares(hands, spares, outside, context.checks, reference);
  return hands.map((h, i) => ({ ...h, findings: findings[i]! as RoundFinding[] }));
}

/**
 * The ledger with one round's places as they were settled. What left the round is a spare again. `before` is the ledger
 * the moves are told from, when some rounds have been settled already: a question may go from one of them to another.
 */
export function withPlaces(records: readonly BankRecord[], round: string, placed: ReadonlyMap<string, Candidate>, before = records): { records: BankRecord[]; moves: Move[] } {
  const was = new Map(before.filter((r) => live(r) && r.place?.round === round).map((r) => [r.place!.slot, r.id]));
  const now = new Map([...placed].map(([slot, c]) => [c.id, slot.replace(/^\d+/, '')]));
  const moves = [...now].filter(([id, slot]) => was.get(slot) !== id).map(([id, slot]): Move => ({ slot, in: id, out: was.get(slot) ?? null, written: false }));
  return {
    records: records.map((r) => {
      const slot = now.get(r.id);
      if (slot) return { ...r, status: r.review?.decision === 'approved' ? 'approved' : 'placed', place: { round, slot } };
      if (!live(r) || r.place?.round !== round) return r;
      const { place: _place, ...rest } = r;
      return { ...rest, status: 'spare' };
    }),
    moves: moves.sort((a, b) => a.slot.slice(1).localeCompare(b.slot.slice(1)) || b.slot.localeCompare(a.slot)),
  };
}

/* ------------------------------------------------------------------ */
/* A revision                                                          */
/* ------------------------------------------------------------------ */

export interface Revised {
  records: BankRecord[];
  /** What was done, in ids, counts and dollars. Nothing in it says what a question is about. */
  report: {
    revision: number;
    changes: { asked: number; passed: string[]; didNotPass: Array<{ id: string; step: string }>; notMade: Array<{ id: string; why: string }> };
    rounds: Array<{ round: number; moves: Move[]; written: number; empty: string[]; findings: string[]; ratingByKind: ReturnType<typeof ratingByKind> }>;
    cost: { total: number; stages: ReturnType<typeof stageTotals> };
  };
}

/** Which revision of a run comes next: the first follows its first review, and writes review-2.html. */
export const nextRevision = (plan: Pick<RunPlan, 'revisions'>) => 2 + (plan.revisions?.length ?? 0);

/**
 * Moves in words, with how hard each question is rated, since a spare can be as easy, or as hard, as the one a person
 * rejected, and with who approved it: they have seen its answer, and may be the one who wants to play this round.
 */
function tell(moves: readonly Move[], records: readonly BankRecord[]): string {
  const rated = (id: string) => (records.find((r) => r.id === id)?.checks.difficulty?.details as { score?: number } | undefined)?.score;
  const approver = (id: string) => records.find((r) => r.id === id && r.review?.decision === 'approved')?.review?.by;
  const named = (id: string, more: Array<string | undefined>) => `${id} (${[rated(id) ? `rated ${rated(id)}` : 'not rated', ...more].filter(Boolean).join(', ')})`;
  return moves.map((m) => `${m.slot} takes ${named(m.in, [m.written ? 'new' : undefined, approver(m.in) ? `approved by ${approver(m.in)}` : undefined])}${m.out ? ` for ${named(m.out, [])}` : ''}`).join('; ');
}

/** Put a reviewed run right: its changes, then its places round by round. The ledger comes back changed, and nothing is saved. `without` are spares to leave alone. */
export async function revise(plan: RunPlan, tools: Tools, at = new Date().toISOString(), without: ReadonlySet<string> = new Set()): Promise<Revised> {
  const { context, models, reference, log } = tools;
  const news = new Map(tools.news.map((n) => [n.id, n]));
  const revision = nextRevision(plan);
  const tag = `v${revision}`;
  const costs: Array<Pass['costs']> = [];
  let records = [...tools.records];

  const asked = changesAsked(plan, records);
  const report: Revised['report'] = { revision, changes: { asked: asked.length, passed: [], didNotPass: [], notMade: [] }, rounds: [], cost: { total: 0, stages: {} } };
  if (asked.length) {
    const { slots, given, change, start } = changeSlots(asked, records);
    log(`Changes: ${given.size} in a person's words, ${change.size} for the writer to make.`);
    const ids = new Set(asked.map((r) => r.id));
    const flow: FlowContext = {
      ...context,
      sources: loadSources(),
      news,
      // A question is not a repeat of what it was.
      others: ownQuestions(records).filter((o) => !ids.has(o.id)),
      given,
      change,
      start,
      spotCheck: (slot) => seeded(seedOf(`${plan.name}/${slot.id}/${tag}/spot`))() < SPOT_SHARE,
      salt: `${plan.name}/${tag}/changes`,
      send: (stage, model, prompt, requests, expected) => tools.send(`${tag}-changes`, stage, model, prompt, requests, expected),
    };
    const result = await makeDrafts(slots, models, flow);
    costs.push(result.costs);
    const byId = new Map(result.runs.map((run) => [run.slot.id, run]));
    records = records.map((r) => {
      const run = byId.get(r.id);
      if (!run) return r;
      // The writer's reply was lost or could not be read: the change is still asked for, and the next revision tries again.
      if (!run.written) {
        report.changes.notMade.push({ id: r.id, why: run.ended?.reason ?? 'no reply' });
        return r;
      }
      if (run.outcome === 'passed') report.changes.passed.push(r.id);
      else report.changes.didNotPass.push({ id: r.id, step: run.ended?.stage ?? 'solve' });
      return withNewWords(r, run);
    });
    log(`  ${report.changes.passed.length} of ${asked.length} passed every check${report.changes.didNotPass.length ? `; back to the person: ${report.changes.didNotPass.map((d) => `${d.id} (${d.step})`).join(', ')}` : ''}.`);
  }

  // The approved spares first, over all the rounds at once; then a question is written for each place still empty.
  const hands = settle(plan, records, new Set(asked.map((r) => r.id)), tools, news, without);
  const before = records;
  const movesOf = hands.map((h) => {
    const settled = withPlaces(records, roundId(plan, h.round), h.placed, before);
    records = settled.records;
    return settled.moves;
  });
  for (const [i, hand] of hands.entries()) {
    const { round, slots } = hand;
    let { placed, findings } = hand;
    const moves = movesOf[i]!;
    let written = 0;
    if (slots.some((s) => !placed.has(s.id))) {
      const standing = new Set([...placed.values()].map((c) => c.id));
      const runOf = new Map<Candidate, SlotRun>();
      const made = await fillRound(plan, i, { name: plan.name, level: plan.level, tier: plan.tier, rounds: plan.rounds.length, seed: plan.seed }, { ...tools, records }, ownQuestions(records).filter((o) => !standing.has(o.id)), [], runOf, { kept: [...placed.values()], tag, avoid: lostAnswers(plan, round, records) });
      costs.push(...made.passes.map((p) => p.costs));
      // New questions join the ledger first, so that a place can name them by their ids.
      const outcomes: Outcome[] = made.runs.map((run) => ({ run, status: run.outcome === 'passed' ? 'spare' : 'rejected' }));
      const had = records.length;
      records = withMore(records, outcomes, { run: plan.name, writer: models.writer, at });
      const fresh = new Map(outcomes.filter((o) => o.run.written).map((o, n) => [o.run, records[had + n]!.id]));
      written = fresh.size;
      placed = new Map([...made.assembled.placed].map(([slot, c]) => [slot, runOf.has(c) ? { ...c, id: fresh.get(runOf.get(c)!)! } : c]));
      findings = made.assembled.findings;
      const settled = withPlaces(records, roundId(plan, round), placed);
      records = settled.records;
      moves.push(...settled.moves.map((m) => ({ ...m, written: true })));
    }
    report.rounds.push({ round, moves, written, empty: slots.filter((s) => !placed.has(s.id)).map((s) => s.id.replace(/^\d+/, '')), findings: findings.map((f) => `${f.level}: ${f.message}`), ratingByKind: ratingByKind([...placed.values()], reference) });
    log(`Round ${round}: ${moves.length ? tell(moves, records) : 'no place changes hands'}. ${placed.size} of ${slots.length} places filled.`);
  }
  const stages = stageTotals(costs);
  report.cost = { total: Math.round(10_000 * Object.values(stages).reduce((a, s) => a + s.cost, 0)) / 10_000, stages };
  return { records, report };
}

/**
 * What a question costs on average, in dollars: a changed one that is worked out in code, a changed one whose fact is
 * looked up, and a new one. By the pilot's revisions and the first high school late round; a second look now and then is in them.
 */
const PRICES = { sum: 0.09, fact: 0.14, written: 0.25 };

/** What a revision would do, as far as that can be said for nothing. */
export function outlook(plan: RunPlan, records: readonly BankRecord[], tools: Pick<Tools, 'context' | 'news' | 'reference'>, without: ReadonlySet<string> = new Set()): string[] {
  const { context, reference } = tools;
  const news = new Map(tools.news.map((n) => [n.id, n]));
  const asked = changesAsked(plan, records);
  const typed = asked.filter((r) => r.review!.edit);
  const out = [`${asked.length} questions to change: ${typed.length} in a person's words, ${asked.length - typed.length} by the writer from a note.`];
  const stopped = new Set<string>();
  for (const r of typed) {
    const errors = checkQuestion(editedDraft(r, r.review!.edit!), context.checks).filter((f) => f.level === 'error');
    if (!errors.length) continue;
    stopped.add(r.id);
    out.push(`  ${r.id} would break a house rule, and goes back to the person before anything is paid for it: ${errors.map((f) => f.message).join(' ')}`);
  }
  out.push(`${usableSpares(plan, records, context.checks).filter((r) => !without.has(r.id)).length} approved spares to draw on.`);
  // The rounds are judged with the new words that are known in place.
  const reworded = new Map(typed.map((r) => [r.id, editedDraft(r, r.review!.edit!).question]));
  const then = records.map((r) => (reworded.has(r.id) ? { ...r, question: reworded.get(r.id)! } : r));
  let empty = 0;
  for (const { round, slots, placed, findings } of settle(plan, then, new Set(asked.map((r) => r.id)), { context, reference }, news, without)) {
    const { moves } = withPlaces(records, roundId(plan, round), placed);
    const open = slots.filter((s) => !placed.has(s.id)).length;
    empty += open;
    const rated = ratingByKind([...placed.values()], reference);
    out.push(`Round ${round}: ${moves.length ? tell(moves, records) : 'no swap'}. ${open} places left to write for. Toss-ups ${rated.tossup.ours ?? '—'} (DOE ${rated.tossup.doe ?? '—'}), bonuses ${rated.bonus.ours ?? '—'} (${rated.bonus.doe ?? '—'}).${findings.length ? `\n  ${findings.map((f) => `${f.level}: ${f.message}`).join('\n  ')}` : ''}`);
  }
  const paid = asked.filter((r) => !stopped.has(r.id));
  const sums = paid.filter((r) => isWorkedOut(reworded.get(r.id) ?? r.question, r.slot!.skill) && !r.slot!.newsId).length;
  out.push(`About $${(PRICES.sum * sums + PRICES.fact * (paid.length - sums) + PRICES.written * empty).toFixed(2)}, going by the rounds so far.`);
  return out;
}

export async function main(argv = process.argv.slice(2), api: ModelApi = everyModel()): Promise<Revised['report'] | null> {
  const value = (name: string, fallback = '') => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 && argv[i + 1] ? argv[i + 1]! : fallback;
  };
  const name = value('name');
  const file = path.join(BANK_DIR, 'runs', name, 'plan.json');
  if (!name || !existsSync(file)) throw new Error('--name says which run to put right. It has to have been made (round.ts) and reviewed (review.ts).');
  const plan = JSON.parse(readFileSync(file, 'utf8')) as RunPlan;
  const records = readLedger(LEDGER_FILE);
  const context = trialContext(loadLibrary(), plan.level);
  const news = loadNews();
  const reference: Reference | null = doeReference(plan.level, plan.tier, MODELS.checker, context.checks.profile);
  const log = (line: string) => console.log(line);
  const without = new Set(argv.flatMap((a, i) => (a === '--without' ? (argv[i + 1] ?? '').split(',') : [])).map((id) => id.trim()).filter(Boolean));
  for (const id of without) if (!records.some((r) => r.id === id && r.status === 'spare')) throw new Error(`--without names spares to leave in the bank, and ${id} is not one.`);
  const spend = new Spend(SPEND_FILE, limitOf(plan, value('budget')), purseOf(name).name);
  if (argv.includes('--dry')) {
    for (const line of outlook(plan, records, { context, news, reference }, without)) log(line);
    log(`The run has $${spend.room().toFixed(2)} left of its $${spend.limit.toFixed(2)}.`);
    return null;
  }

  const rounds = plan.rounds.map(({ round, slots }) => ({ id: roundId(plan, round), slots }));
  const gaps = rounds.flatMap(({ id, slots }) => slots.filter((s) => !records.some((r) => live(r) && r.place?.round === id && r.place.slot === s.id.replace(/^\d+/, '')))).length;
  if (!records.some((r) => r.made.run === name)) throw new Error(`The run "${name}" is not finished: npx tsx scripts/gen/round.ts --name ${name} goes on from where it stopped.`);
  if (gaps === 0 && changesAsked(plan, records).length === 0) {
    if (!records.some((r) => r.made.run === name && r.review)) throw new Error(`Nobody's decisions on "${name}" have been read in yet: npm run gen:review -- --read <the file the review page saved>.`);
    log(`Nothing in "${name}" is waiting for a change, and every place is filled.`);
    return null;
  }

  const save = (p: RunPlan) => writeFileSync(file, `${JSON.stringify(p, null, 1)}\n`);
  save(plan);
  const before = spend.total();
  log(`${name}: revision ${nextRevision(plan)}. Spent on the run so far: $${before.toFixed(2)} of its $${spend.limit.toFixed(2)} limit.`);
  const at = new Date().toISOString();
  const { records: after, report } = await revise(plan, { context, models: MODELS, news, records, reference, keep: save, log, send: sender(name, api, spend, 'live', log) }, at, without);
  writeLedger(after);
  const done: RunPlan = { ...plan, revisions: [...(plan.revisions ?? []), at] };
  save(done);
  const dir = path.join(BANK_DIR, 'rounds', name);
  mkdirSync(dir, { recursive: true });
  const page = writeRounds(dir, done, after);
  writeFileSync(path.join(dir, `revision-${report.revision}.json`), `${JSON.stringify(report, null, 1)}\n`);
  for (const r of report.rounds) log(`Round ${r.round}: toss-ups ${r.ratingByKind.tossup.ours ?? '—'} (DOE's in this mix ${r.ratingByKind.tossup.doe ?? '—'}), bonuses ${r.ratingByKind.bonus.ours ?? '—'} (${r.ratingByKind.bonus.doe ?? '—'}).${r.findings.length ? `\n  ${r.findings.join('\n  ')}` : ''}`);
  log(`This revision spent $${(spend.total() - before).toFixed(2)}; the run stands at $${spend.total().toFixed(2)}.`);
  log(page ? `To read again: ${path.join(dir, page)}` : 'Nothing is left to read: every question that stands is approved.');
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) trial(async () => void (await main()));
