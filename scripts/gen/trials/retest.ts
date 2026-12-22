/**
 * The re-test: should the 5.6 models take the places the 5.5 models were measured for in stage B?
 *
 *   npx tsx scripts/gen/trials/retest.ts                 what each step sends, its cost and its marks (free)
 *   npx tsx scripts/gen/trials/retest.ts --preflight     whether the API takes every step's request (free: it only counts tokens)
 *   npx tsx scripts/gen/trials/retest.ts --step 1 --budget 30 [--limit 8]
 *   npx tsx scripts/gen/trials/retest.ts --step 2 --budget 30 [--limit 4]
 *   npx tsx scripts/gen/trials/retest.ts --step 3 --budget 30 --checker claude-opus-5-6 [--limit 4]
 *
 *  1. The screen. Each 5.6 model as a blind solver on DOE's questions, and as the difficulty rater. It is asked
 *     every biology question of the sample, since the 5.6 models' biology safeguards are wider than the 5.5 models'.
 *  2. The writer comparison on the slots of November 2026, with the two 5.6 models. November's questions are lost, so
 *     Opus 5.5, which rated them and DOE's own, rates the new ones too: that is the scale the two runs share.
 *  3. The other checks, by the model that would check the chosen writer: the duplicate judge, the recomputation,
 *     the source check and the second look.
 *
 * Every step ends by holding its results against marks. The marks are written here, before any 5.6 result was seen, so
 * that they cannot be fitted to one. Several of November's results were near perfect, so those tests can show that a
 * newer model is worse, and hardly that it is better.
 *
 * --budget is needed for a paid step and has no default: it is the most the bank's whole record of spending may
 * reach. A run with --limit is a trial of the trial: it writes no summary and is held against no mark. A step is not
 * begun unless its whole estimate fits under the budget; --resume goes on with one that was stopped part way, whose
 * replies so far are on file and are not paid for again. Each trial still stops at the budget.
 */
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Level } from '../../../src/core/schema';
import { makeDrafts } from '../flow';
import { loadLabs } from '../labs';
import { loadLibrary, type LibraryQuestion } from '../library';
import { NO_USAGE, Spend, toParams, type ModelApi, type ModelReply, type ModelRequest } from '../llm';
import { loadSources } from '../sources';
import { computeRequest } from '../steps/compute';
import { secondLookRequest } from '../steps/second';
import { sourceRequest } from '../steps/source';
import { isIdentifyAll, isNumericAnswer, isRank } from '../text';
import type { Tier } from '../types';
import { connect } from '../workspace';
import { computeTrial, secondTrial, sourceTrial, spread } from './checks';
import { SPEND_FILE, trial, trialArgs, TRIALS_DIR, writeSummary, type TrialArgs } from './common';
import { known, novembersSubset, rate, ratedSet, sampleDoe, screenSet, solve, type SampleItem } from './doe';
import { judgeTrial } from './judge';
import { scripted } from './standin';
import { checkerFor, trialContext, trialSlots, WRITERS, writersTrial } from './writers';

/** The models on trial. */
export const NEW_MODELS = ['claude-opus-5-6', 'claude-sonnet-5-6'];
/** Rated November's questions and DOE's, and rates the new ones, so that the two runs share a scale. */
export const YARDSTICK = 'claude-opus-5-5';
const LEVEL: Level = 'HS';
const TIER: Tier = 'late';
const SLOTS = 60;

/** Dollars a full step should cost: November's calls and tokens at today's prices. A 5.6 model may use more tokens, or fewer. */
export const ESTIMATES: Readonly<Record<string, number>> = { '1': 2.55, '2': 9.45, '3 claude-opus-5-6': 7.28, '3 claude-sonnet-5-6': 3.97 };

/* ------------------------------------------------------------------ */
/* Marks                                                               */
/* ------------------------------------------------------------------ */

/** One result beside November's and the mark it must meet. `met` is null when the figure is only for the reader. */
export interface Mark {
  what: string;
  november: string;
  now: string;
  mark: string;
  met: boolean | null;
}

type KnownSummary = Pick<Awaited<ReturnType<typeof known>>, 'caught' | 'of'>;
type SolveSummary = Pick<Awaited<ReturnType<typeof solve>>, 'results' | 'calls'>;
type RateSummary = Pick<Awaited<ReturnType<typeof rate>>, 'HS' | 'results'>;
type WritersSummary = Pick<Awaited<ReturnType<typeof writersTrial>>, 'writers' | 'oneCheckersView'>;
type JudgeSummary = Pick<Awaited<ReturnType<typeof judgeTrial>>, 'repeats' | 'different'>;
type ComputeSummary = Pick<Awaited<ReturnType<typeof computeTrial>>, 'questions' | 'read' | 'ranCode' | 'disagreements'>;
type SourceSummary = Pick<Awaited<ReturnType<typeof sourceTrial>>, 'rightKeys' | 'wrongKeys' | 'disputedKeys' | 'renamedLab'>;
type SecondSummary = Pick<Awaited<ReturnType<typeof secondTrial>>, 'wrongKeys' | 'disputedKeys' | 'rightKeysWithAWrongSolver' | 'spotChecks'>;

const percent = (x: number) => `${(100 * x).toFixed(1)}%`;
const earlier = <T>(name: string): T => JSON.parse(readFileSync(path.join(TRIALS_DIR, `${name}.json`), 'utf8')) as T;

/** How often a solver agreed with DOE's key, and how often it raised a doubt, over the given questions it answered. */
function asSolver(rows: SolveSummary['results'], ids: ReadonlySet<string>) {
  const answered = rows.filter((r) => ids.has(r.id) && r.verdict);
  const of = Math.max(1, answered.length);
  return { asked: rows.filter((r) => ids.has(r.id)).length, answered: answered.length, agrees: answered.filter((r) => r.verdict === 'agrees').length / of, doubted: answered.filter((r) => r.doubts.length).length / of };
}

/** The mean rating of DOE's questions of a level and tier, Energy left out as the writers' slots leave it out. */
export function doeMean(rated: Pick<RateSummary, 'results'>, level: Level, tier: Tier): number {
  const scores = rated.results.filter((r) => r.level === level && r.tier === tier && r.subject !== 'energy' && r.score !== null).map((r) => r.score!);
  return scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
}

/** Opus 5.5 on the 240 questions, from the README: that run had a --limit, so it left no summary. */
const OPUS_5_5_ON_THE_240 = { agrees: 0.971, doubted: 0.083 };

/** Step 1, for one model. `sample` is the whole DOE sample. */
export function screenMarks(model: string, results: { known: KnownSummary; screen: SolveSummary; rated: RateSummary }, sample: readonly SampleItem[]): Mark[] {
  const ids = new Set(novembersSubset(sample).map((s) => s.id));
  const opus = model.includes('opus');
  const before = opus ? OPUS_5_5_ON_THE_240 : asSolver(earlier<SolveSummary>('doe-solve.claude-sonnet-5-5').results, ids);
  const ratedBefore = earlier<RateSummary>(`doe-rate.claude-${opus ? 'opus' : 'sonnet'}-5-5`);
  const now = asSolver(results.screen.results, ids);
  const declined = (biology: boolean) => results.screen.results.filter((r) => (r.subject === 'biology') === biology && r.outcome === 'refused').length;
  const asked = (biology: boolean) => results.screen.results.filter((r) => (r.subject === 'biology') === biology).length;
  const unread = results.screen.results.filter((r) => !r.verdict && r.outcome !== 'refused').length;
  return [
    { what: 'Wrong or disputed keys caught', november: '9 of 9', now: `${results.known.caught} of ${results.known.of}`, mark: 'all of them', met: results.known.caught === results.known.of },
    { what: 'Agrees with DOE’s key, on November’s 240', november: percent(before.agrees), now: percent(now.agrees), mark: 'no more than 3 points lower', met: now.agrees >= before.agrees - 0.03 },
    { what: 'Right keys it would send to the second look', november: percent(before.doubted), now: percent(now.doubted), mark: 'no more than 5 points higher', met: now.doubted <= before.doubted + 0.05 },
    { what: 'Biology questions declined', november: '0', now: `${declined(true)} of ${asked(true)}`, mark: 'at most 2', met: declined(true) <= 2 },
    { what: 'Other questions declined', november: '0', now: `${declined(false)} of ${asked(false)}`, mark: 'at most 1', met: declined(false) <= 1 },
    { what: 'Questions with no answer for another reason', november: opus ? 'not recorded' : '1 of 1200', now: `${unread} of ${results.screen.results.length}`, mark: 'at most 4', met: unread <= 4 },
    { what: 'As rater: tells DOE’s HS late questions from early ones', november: percent(ratedBefore.HS.separation), now: percent(results.rated.HS.separation), mark: 'at least 58% (a coin gives 50%)', met: results.rated.HS.separation >= 0.58 },
    { what: 'As rater: DOE’s HS late rounds without Energy, mean', november: doeMean(ratedBefore, 'HS', 'late').toFixed(2), now: doeMean(results.rated, 'HS', 'late').toFixed(2), mark: 'for step 2', met: null },
  ];
}

/** How far a writer's questions may stand from DOE's late rounds in difficulty: the pilot's own bar for stage C. */
const DIFFICULTY_BAR = 0.3;

/** The yardstick's mean rating of a writer's questions, less its mean for DOE's late rounds. */
function fromDoe(summary: WritersSummary, writer: string): number | null {
  const mean = summary.oneCheckersView.find((v) => v.checker === YARDSTICK)?.sets.find((s) => s.writer === writer)?.meanRating ?? null;
  return mean === null ? null : mean - doeMean(earlier<RateSummary>(`doe-rate.${YARDSTICK}`), LEVEL, TIER);
}

/** Step 2, for one writer's set-up. */
export function writerMarks(writer: string, summary: WritersSummary): Mark[] {
  const november = earlier<WritersSummary>(`writers.${LEVEL}-${TIER}`.toLowerCase());
  const sibling = writer.includes('opus') ? 'claude-opus-5-5' : 'claude-sonnet-5-5';
  const now = summary.writers.find((w) => w.writer === writer)!;
  const was = november.writers.find((w) => w.writer === sibling)!;
  const seen = (s: WritersSummary, name: string) => s.oneCheckersView.find((v) => v.checker === YARDSTICK)?.sets.find((x) => x.writer === name);
  const doubted = (s: WritersSummary, name: string) => (seen(s, name) ? `${seen(s, name)!.withADoubt} of ${seen(s, name)!.questions}` : 'not measured');
  const through = (w: typeof now) => w.solver.passed + w.solver.toSecondLook;
  const gap = fromDoe(summary, writer);
  const gapBefore = fromDoe(november, sibling);
  const signed = (x: number | null) => (x === null ? 'not measured' : `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`);
  const view = seen(summary, writer);
  return [
    { what: 'Slots that came through', november: `${through(was)} of ${was.slots}`, now: `${through(now)} of ${now.slots}`, mark: 'at least nine in ten', met: through(now) >= 0.9 * now.slots },
    { what: 'Opus 5.5 as solver: questions with a doubt', november: doubted(november, sibling), now: doubted(summary, writer), mark: 'at most 5%, rounded up', met: !!view && view.withADoubt <= Math.ceil(0.05 * view.questions) },
    { what: 'Opus 5.5 as rater: harder (+) than DOE’s late rounds by', november: signed(gapBefore), now: signed(gap), mark: `within ${DIFFICULTY_BAR}`, met: gap !== null && Math.abs(gap) <= DIFFICULTY_BAR },
    { what: 'Cost of a clean question', november: `$${was.cost.perPassed}`, now: `$${now.cost.perPassed ?? '—'}`, mark: 'at most a quarter more', met: now.cost.perPassed !== null && now.cost.perPassed <= 1.25 * was.cost.perPassed! },
    { what: 'Ideas that repeat the library', november: percent(was.ideas.repeats), now: percent(now.ideas.repeats), mark: 'for the reader', met: null },
    { what: 'Median stem, toss-up and bonus, in words (DOE: 20 and 24.5)', november: `${was.stemWordsMedian.tossup} and ${was.stemWordsMedian.bonus}`, now: `${now.stemWordsMedian.tossup} and ${now.stemWordsMedian.bonus}`, mark: 'for the reader', met: null },
    { what: 'Requests declined by the model asked, by step', november: '0', now: Object.keys(now.refusals).length ? JSON.stringify(now.refusals) : '0', mark: 'for the reader', met: null },
  ];
}

export const allMet = (marks: readonly Mark[]) => marks.every((m) => m.met !== false);

/**
 * The writer step 2 points to. Of those that meet every mark, the one whose questions stand nearer DOE's in
 * difficulty; when the two are within a tenth of a point of each other, the cheaper by the clean question. When
 * neither does, Sonnet 5.5, which November chose.
 */
export function chooseWriter(summary: WritersSummary): { writer: string; why: string } {
  const fit = summary.writers.filter((w) => allMet(writerMarks(w.writer, summary))).map((w) => ({ writer: w.writer, away: Math.abs(fromDoe(summary, w.writer)!), cost: w.cost.perPassed! }));
  if (fit.length === 0) return { writer: 'claude-sonnet-5-5', why: 'Neither 5.6 writer meets every mark, so November’s choice stands.' };
  if (fit.length === 1) return { writer: fit[0]!.writer, why: 'It is the only one that meets every mark.' };
  const [a, b] = fit as [(typeof fit)[number], (typeof fit)[number]];
  if (Math.abs(a.away - b.away) > 0.1) return { writer: a.away < b.away ? a.writer : b.writer, why: 'Both meet every mark, and its questions stand nearer DOE’s in difficulty.' };
  return { writer: a.cost <= b.cost ? a.writer : b.writer, why: 'Both meet every mark and are as near DOE’s difficulty as each other, and it costs less a clean question.' };
}

/** Step 3: the checks by one model. November measured the first three with Sonnet 5.5 and the second look with Opus 5.5. */
export function checkerMarks(results: { judge: JudgeSummary; compute: ComputeSummary; source: SourceSummary; second: SecondSummary }): Mark[] {
  const before = { judge: earlier<JudgeSummary>('judge.claude-sonnet-5-5'), compute: earlier<ComputeSummary>('compute.claude-sonnet-5-5'), source: earlier<SourceSummary>('source.claude-sonnet-5-5'), second: earlier<SecondSummary>('second.claude-opus-5-5') };
  const row = (what: string, mark: string, show: (r: typeof before) => string, met: boolean): Mark => ({ what, november: show(before), now: show(results), mark, met });
  const { judge, compute, source, second } = results;
  const wrong = (s: SourceSummary) => s.wrongKeys.contradicted + s.disputedKeys.contradicted;
  const ofWrong = (s: SourceSummary) => s.wrongKeys.questions + s.disputedKeys.questions;
  const sameValue = (c: ComputeSummary) => c.read - c.disagreements.filter((d) => d.verdict === 'disagrees').length;
  const overturned = (s: SecondSummary) => s.wrongKeys.keyWrong + s.disputedKeys.keyWrong;
  const rightOnes = (s: SecondSummary) => [s.rightKeysWithAWrongSolver, s.spotChecks];
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return [
    row('Judge: repeats thrown away', 'at least 52 of 55', (r) => `${r.judge.repeats.thrownAway} of ${r.judge.repeats.drafts}`, judge.repeats.thrownAway >= 52),
    row('Judge: different drafts kept', 'at least 45 of 56', (r) => `${r.judge.different.kept} of ${r.judge.different.drafts}`, judge.different.kept >= 45),
    row('Recompute: the key’s value', 'at least 57 of 60', (r) => `${sameValue(r.compute)} of ${r.compute.questions}`, sameValue(compute) >= 57),
    row('Recompute: ran code', 'at least 59 of 60', (r) => `${r.compute.ranCode} of ${r.compute.questions}`, compute.ranCode >= 59),
    row('Source: right keys supported', 'at least 38 of 40', (r) => `${r.source.rightKeys.supported} of ${r.source.rightKeys.questions}${r.source.rightKeys.unread ? `, ${r.source.rightKeys.unread} with no verdict` : ''}`, source.rightKeys.supported >= 38),
    row('Source: right keys contradicted', 'none', (r) => String(r.source.rightKeys.contradicted), source.rightKeys.contradicted === 0),
    row('Source: wrong or disputed keys contradicted', 'at least 8 of 9', (r) => `${wrong(r.source)} of ${ofWrong(r.source)}`, wrong(source) >= 8),
    { ...row('Source: a lab’s new name noticed', 'for the reader', (r) => `${r.source.renamedLab.noticedTheNewName} of ${r.source.renamedLab.questions}`, true), met: null },
    row('Second look: wrong or disputed keys overturned', 'all 9', (r) => `${overturned(r.second)} of ${ofWrong(source)}`, overturned(second) === second.wrongKeys.questions + second.disputedKeys.questions),
    row('Second look: right keys overturned', 'none', (r) => String(sum(rightOnes(r.second).map((g) => g.keyWrong))), sum(rightOnes(second).map((g) => g.keyWrong)) === 0),
    row('Second look: right keys called ambiguous', 'at most 3 of 14', (r) => `${sum(rightOnes(r.second).map((g) => g.ambiguous))} of ${sum(rightOnes(r.second).map((g) => g.questions))}`, sum(rightOnes(second).map((g) => g.ambiguous)) <= 3),
  ];
}

export function printMarks(title: string, marks: readonly Mark[], log: (line: string) => void = console.log): void {
  log(`\n${title}: ${marks.filter((m) => m.met).length} of ${marks.filter((m) => m.met !== null).length} marks met`);
  for (const m of marks) log(`  ${m.met === null ? '      ' : m.met ? 'met   ' : 'MISSED'}  ${m.what}: ${m.now} (November: ${m.november}; mark: ${m.mark})`);
}

/* ------------------------------------------------------------------ */
/* The steps                                                           */
/* ------------------------------------------------------------------ */

const withModel = (args: TrialArgs, model: string, mode: TrialArgs['mode']): TrialArgs => ({ ...args, model, mode });

export async function stepOne(library: LibraryQuestion[], sample: SampleItem[], args: TrialArgs, api?: ModelApi) {
  // What needs no tool goes as a batch, at half price; a small run goes live, to be answered at once.
  const mode = args.limit ? 'live' : 'batch';
  const out: Record<string, Mark[]> = {};
  for (const model of NEW_MODELS) {
    const results = {
      known: await known(library, withModel(args, model, 'live'), api),
      screen: await solve(args.limit ? spread(screenSet(sample), args.limit) : screenSet(sample), withModel(args, model, mode), api, 'doe-screen'),
      rated: await rate(library, args.limit ? spread(sample, args.limit) : sample, withModel(args, model, mode), api, sample),
    };
    out[model] = screenMarks(model, results, sample);
  }
  return out;
}

export async function stepTwo(library: LibraryQuestion[], args: TrialArgs, api?: ModelApi) {
  const summary = await writersTrial(library, { level: LEVEL, tier: TIER, slots: SLOTS, writers: NEW_MODELS, yardstick: YARDSTICK }, withModel(args, '', 'live'), api);
  return { marks: Object.fromEntries(NEW_MODELS.map((w) => [w, writerMarks(w, summary)])), choice: chooseWriter(summary) };
}

export async function stepThree(library: LibraryQuestion[], sample: SampleItem[], checker: string, args: TrialArgs, api?: ModelApi) {
  const live = withModel(args, checker, 'live');
  const results = {
    judge: await judgeTrial(withModel(args, checker, args.limit ? 'live' : 'batch'), api),
    compute: await computeTrial(sample, live, api),
    source: await sourceTrial(library, sample, live, api),
    second: await secondTrial(library, sample, live, api),
  };
  return checkerMarks(results);
}

/* ------------------------------------------------------------------ */
/* The preflight                                                       */
/* ------------------------------------------------------------------ */

/**
 * One request of every step, as the pipeline would send it with this writer and checker. The flow is run on a few
 * slots with scripted replies, so the requests are the real ones; nothing is sent and nothing is kept.
 */
export async function oneOfEach(library: LibraryQuestion[], sample: readonly SampleItem[], writer: string): Promise<Array<{ step: string; request: ModelRequest }>> {
  const checker = checkerFor(writer);
  const slots = trialSlots(LEVEL, TIER, 8);
  const open = slots.filter((s) => s.form === 'short_answer');
  // One draft that needs the repair and one answer that needs the matcher, so that both steps are asked.
  const answer = scripted({ brokenOnce: new Set(slots.filter((s) => s.form === 'multiple_choice').slice(0, 1).map((s) => s.id)), solverWrong: new Set(open.slice(-1).map((s) => s.id)) });
  const out: Array<{ step: string; request: ModelRequest }> = [];
  await makeDrafts(slots, { writer, checker, ideaJudge: 'claude-haiku-5-5', matcher: 'claude-haiku-5-5' }, {
    ...trialContext(library, LEVEL),
    salt: 'preflight',
    send: async (stage, _model, _prompt, requests) => {
      out.push({ step: stage, request: requests[0]! });
      return new Map(requests.map((r): [string, ModelReply] => {
        const json = answer(r.user, r.system);
        return [r.id, { id: r.id, step: r.step, model: r.model, at: '', outcome: 'ok', text: JSON.stringify(json), json, citations: [], codeRuns: 0, usage: NO_USAGE, batch: false, cost: 0 }];
      }));
    },
  });
  const numeric = sample.find((s) => s.level === LEVEL && isNumericAnswer(s.question))!;
  const fact = sample.find((s) => s.level === LEVEL && !isNumericAnswer(s.question) && !isIdentifyAll(s.question.stem) && !isRank(s.question.stem))!;
  const lists = loadSources();
  const labs = loadLabs();
  out.push(
    { step: 'compute', request: computeRequest('compute', numeric.question, LEVEL, checker) },
    { step: 'source', request: sourceRequest('source', fact.question, LEVEL, lists, labs, checker) },
    { step: 'second look, search', request: secondLookRequest('second-fact', fact.question, LEVEL, ['A solver answered otherwise.'], lists, labs, checker) },
    { step: 'second look, code', request: secondLookRequest('second-number', numeric.question, LEVEL, ['A solver answered otherwise.'], lists, labs, checker) },
  );
  return out;
}

/** Asks the API to count each request's tokens. That is free, no model runs, and a request a model would not take is refused. */
export async function preflight(library: LibraryQuestion[], sample: readonly SampleItem[], count: (params: Omit<ReturnType<typeof toParams>, 'max_tokens'>) => Promise<number>, log: (line: string) => void = console.log): Promise<boolean> {
  let fine = true;
  for (const writer of NEW_MODELS) {
    log(`\n${writer} writes, ${checkerFor(writer)} checks:`);
    for (const { step, request } of await oneOfEach(library, sample, writer)) {
      const { max_tokens: _, ...params } = toParams(request);
      try {
        log(`  taken    ${step} (${request.model}, ${request.effort} effort): ${await count(params)} tokens in`);
      } catch (err) {
        fine = false;
        log(`  REFUSED  ${step} (${request.model}): ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }
  return fine;
}

function plan(sample: readonly SampleItem[]): void {
  const screen = screenSet(sample);
  console.log(`Step 1, about $${ESTIMATES['1']!.toFixed(2)}: ${NEW_MODELS.join(' and ')}, each on 9 wrong or disputed keys, ${screen.length} DOE questions (${screen.filter((s) => s.subject === 'biology').length} of them biology) and ${ratedSet(sample).length} ratings.`);
  console.log(`Step 2, about $${ESTIMATES['2']!.toFixed(2)}: ${SLOTS} ${LEVEL} ${TIER}-round slots without Energy, filled by each of them; ${YARDSTICK} solves and rates both sets.`);
  console.log(`Step 3, about $${ESTIMATES['3 claude-opus-5-6']!.toFixed(2)} with Opus 5.6 as the checker, $${ESTIMATES['3 claude-sonnet-5-6']!.toFixed(2)} with Sonnet 5.6: 124 drafts judged, 60 answers recomputed, 54 sources checked, 23 second looks.`);
  console.log(`Estimates are November's calls and tokens at today's prices. Recorded spending so far: $${new Spend(SPEND_FILE, 0).total().toFixed(2)}, in ${SPEND_FILE}`);
  console.log(`November's writers, for comparison, were ${WRITERS.join(' and ')}. The marks are in this file, and in scripts/gen/README.md.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  trial(async () => {
    const argv = process.argv.slice(2);
    const value = (name: string) => {
      const i = argv.indexOf(`--${name}`);
      return i >= 0 ? argv[i + 1] : undefined;
    };
    const library = loadLibrary();
    const sample = sampleDoe(library);
    const step = value('step');
    if (argv.includes('--preflight')) {
      const { client } = connect();
      if (!(await preflight(library, sample, async (params) => (await client.messages.countTokens(params)).input_tokens))) process.exitCode = 1;
      return;
    }
    if (step === undefined) {
      plan(sample);
      return;
    }
    if (!['1', '2', '3'].includes(step)) throw new Error('--step is 1, 2 or 3.');
    if (value('budget') === undefined) throw new Error('A paid step needs --budget: the most, in dollars, that the recorded spending may reach.');
    const checker = value('checker') ?? '';
    if (step === '3' && !NEW_MODELS.includes(checker)) throw new Error(`Step 3 needs --checker: ${NEW_MODELS.join(' or ')}, whichever would check the writer that step 2 chose.`);
    const args = trialArgs({ model: '', mode: 'live' });
    // The whole step must fit before any of it is sent, so that it does not stop half way.
    if (!args.limit && !args.flags.has('resume')) new Spend(SPEND_FILE, args.budget).check(ESTIMATES[step === '3' ? `3 ${checker}` : step]!, `Step ${step}`);
    let marks: Record<string, Mark[]>;
    let choice: ReturnType<typeof chooseWriter> | undefined;
    if (step === '1') marks = await stepOne(library, sample, args);
    else if (step === '2') ({ marks, choice } = await stepTwo(library, args));
    else marks = { [checker]: await stepThree(library, sample, checker, args) };
    const spent = new Spend(SPEND_FILE, args.budget).total();
    if (args.limit) {
      console.log(`\nA small run: it shows that step ${step} works and what a call costs, and is held against no mark. Recorded spending: $${spent.toFixed(2)}.`);
      return;
    }
    for (const [model, rows] of Object.entries(marks)) printMarks(model, rows);
    if (choice) console.log(`\nThe rule picks ${choice.writer} as the writer. ${choice.why}`);
    const name = step === '3' ? `retest.step-3.${checker}` : `retest.step-${step}`;
    console.log(`\nMarks: ${path.relative(process.cwd(), writeSummary(name, { about: `The re-test with the 5.6 models, step ${step} (scripts/gen/trials/retest.ts): each result beside November 2026's and the mark set for it before the run.`, run: new Date().toISOString().slice(0, 10), marks, ...(choice ? { choice } : {}) }))}. Recorded spending: $${spent.toFixed(2)}.`);
  });
}
