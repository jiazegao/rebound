/**
 * Trial: how hard are the toss-ups that today's instructions make?
 *
 *   npx tsx scripts/gen/trials/tossups.ts --name pilot --stage c [--limit 12] [--ideas] [--budget 30]
 *
 * The second pilot's toss-ups came out half a point harder than DOE's. This fills the toss-up slots of a run's plan once
 * more, as far as a finished question and its rating, and sets them beside DOE's and beside the run's own: the same
 * slots, so topic, form and skill are alike on both sides.
 *
 * A slot whose question falls out is tried once more, with its spare idea or with new ones, as a run would do.
 *
 * It spends on nothing but what it measures. The text screen and the blind solver are the model on this computer, a
 * strict judge of repeats (README.md, "A second solver from another company"), and the other checks of the key do not
 * run. So these questions are a measurement: they stay in the bank's trials folder, and none goes into a round.
 *
 * --ideas stops when each slot has its idea, for a quarter of the price: the ratings of the ideas, which are free, already
 * say most of how hard the questions will be.
 *
 * The marks were set before the first reply was seen: the mean within a quarter point of DOE's in the same mix of
 * categories, and at most 7 of 46 rated 4 or 5, as DOE's own have.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { doeRatings, doeReference, expectedRating, RATING_MARGIN } from '../assemble';
import { ownQuestions } from '../bank';
import { chooseIdeas, ideaGroups, makeDrafts, type FlowContext, type FlowResult, type OwnQuestion, type SlotRun, type Stage } from '../flow';
import { BANK_DIR, readLedger } from '../ledger';
import { loadLibrary } from '../library';
import { LOCAL_MODEL, type ModelApi } from '../llm';
import { loadNews } from '../news';
import { AIMS, aimsFor, EASY, MODELS, stageTotals, type RunPlan } from '../round';
import { IDEAS_PROMPT } from '../steps/ideas';
import { RATE_PROMPT } from '../steps/rate';
import { asReadWithAnswer } from '../steps/show';
import { WRITE_PROMPT } from '../steps/write';
import { median, wordCount } from '../text';
import type { BankRecord, Slot } from '../types';
import { reachOf } from '../steps/brief';
import { runTrial, trial, trialArgs, writeSummary, type TrialArgs } from './common';
import { trialContext } from './writers';

/** Of 46 toss-ups, the most that may be rated 4 or 5: DOE's own have 15% such. */
export const HARD_SHARE = 7 / 46;
/** Steps given to the model on this computer here, whatever the pipeline gives them to. */
const AT_HOME: ReadonlySet<Stage> = new Set<Stage>(['text-screen', 'solve']);

const mean = (xs: readonly number[]) => (xs.length ? Math.round((100 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 100 : null);
const spread = (xs: readonly number[]) => [1, 2, 3, 4, 5].map((s) => xs.filter((x) => x === s).length);
const numbers = (xs: ReadonlyArray<number | null | undefined>) => xs.filter((x): x is number => typeof x === 'number');

/** A run's own rating of a question it kept. */
const ratingOf = (r: BankRecord) => (r.checks.difficulty?.details as { score?: number } | undefined)?.score;

/** The mean rating by what a slot asks for. */
function by(runs: readonly SlotRun[], key: (s: Slot) => string) {
  const out: Record<string, { n: number; mean: number | null }> = {};
  for (const k of [...new Set(runs.map((r) => key(r.slot)))].sort()) {
    const mine = numbers(runs.filter((r) => key(r.slot) === k).map((r) => r.rating));
    out[k] = { n: mine.length, mean: mean(mine) };
  }
  return out;
}

/** The first so many slots of a round, in whole idea requests, so that a full run afterwards asks the same ones. */
export function firstGroups(slots: readonly Slot[], limit: number, aims: ReadonlyMap<string, number> = new Map()): Slot[] {
  const some = new Set<string>();
  for (const group of ideaGroups(slots, (s) => reachOf(s, aims.get(s.id)))) if (some.size < limit) for (const s of group) some.add(s.id);
  return slots.filter((s) => some.has(s.id));
}

/** How the ideas of some slots are rated: those the screen left, and those chosen, with and without an aim. */
function ideaSpread(runs: readonly SlotRun[]) {
  const open = runs.map((r) => r.ideas.filter((i) => i.relation && i.relation !== 'same' && i.relation !== 'reversed'));
  // What the instructions alone would come to: the idea each slot would have taken without an aim.
  const unaimed = open.map((ideas) => {
    const { chosen } = chooseIdeas(ideas.map((i) => ({ ...i, dropped: undefined })), new Set());
    return ideas.find((i) => i.idea === chosen)?.rating;
  });
  const taken = runs.map((r) => r.ideas.find((i) => i.idea === r.chosen)?.rating);
  const view = (xs: ReadonlyArray<number | null | undefined>) => ({ mean: mean(numbers(xs)), spread: spread(numbers(xs)) });
  return { open: view(open.flat().map((i) => i.rating)), chosen: view(taken), withoutAnAim: view(unaimed) };
}

export async function tossupTrial(name: string, args: TrialArgs, api?: ModelApi) {
  const plan = JSON.parse(readFileSync(path.join(BANK_DIR, 'runs', name, 'plan.json'), 'utf8')) as RunPlan;
  const records = readLedger();
  const context = trialContext(loadLibrary(), plan.level);
  const news = new Map(loadNews().map((n) => [n.id, n]));
  const reference = doeReference(plan.level, plan.tier, MODELS.checker, context.checks.profile);
  if (!reference) throw new Error(`${MODELS.checker} has rated none of DOE's questions, so there is nothing to compare with.`);

  const results: FlowResult[] = [];
  /** The first try at every slot, and what each slot has in the end. */
  const firsts: SlotRun[] = [];
  const runs: SlotRun[] = [];
  const aimed = new Map<string, number>();
  const mine: OwnQuestion[] = [];
  let left = args.limit || Infinity;
  for (const { round, slots } of plan.rounds) {
    const all = slots.filter((s) => s.kind === 'tossup');
    const aims = aimsFor(slots, `${name}/r${round}/aims`);
    for (const [id, aim] of aims) aimed.set(id, aim);
    const some = left < all.length ? firstGroups(all, left, aims) : all;
    left -= some.length;
    if (some.length === 0) continue;
    const fill = async (tag: string, asked: readonly Slot[], more: Pick<FlowContext, 'start' | 'avoid' | 'insist'>) => {
      const result = await makeDrafts(asked, { writer: MODELS.writer, ideaJudge: MODELS.ideaJudge, matcher: MODELS.matcher, checker: MODELS.checker, ideaRater: LOCAL_MODEL }, {
        ...context,
        ...more,
        news,
        others: [...ownQuestions(records), ...mine],
        aim: (slot) => aims.get(slot.id) ?? EASY,
        shorten: true,
        ideasOnly: args.flags.has('ideas'),
        salt: `tossups/${name}/r${round}${tag}`,
        send: (stage, model, prompt, requests, expected) => {
          const who = AT_HOME.has(stage) ? LOCAL_MODEL : model;
          return runTrial(`tossups-${name}/r${round}${tag}-${stage}-${who}-${prompt}`, requests.map((r) => ({ ...r, model: who })), args, expected, api, true);
        },
      });
      results.push(result);
      for (const r of result.runs) if (r.written && r.outcome !== 'ended') mine.push({ id: `trial-${r.slot.id}`, question: r.written.draft.question, topic: r.slot.topic });
      return result.runs;
    };
    const first = await fill('', some, { insist: () => true });
    firsts.push(...first);
    const lost = args.flags.has('ideas') ? [] : first.filter((r) => r.outcome === 'ended');
    const again = lost.length ? await fill('-again', lost.map((r) => r.slot), { start: new Map(lost.flatMap((r) => (r.spare ? [[r.slot.id, r.spare] as const] : []))), avoid: new Map(lost.map((r) => [r.slot.id, r.ideas.map((i) => i.idea.answer)])) }) : [];
    runs.push(...first.map((r) => again.find((a) => a.slot.id === r.slot.id) ?? r));
  }

  const rated = ideaSpread(firsts);
  const stages = stageTotals(results.map((r) => r.costs));
  const cost = { total: Math.round(10_000 * Object.values(stages).reduce((a, s) => a + s.cost, 0)) / 10_000, stages };
  const ideas = results.flatMap((r) => r.runs).flatMap((r) => r.ideas);
  const repeats = ideas.filter((i) => i.relation === 'same' || i.relation === 'reversed').length;
  if (args.flags.has('ideas')) {
    console.log(`\n${runs.length} slots, ${runs.filter((r) => !r.chosen).length} with no idea left; ${repeats} of ${ideas.length} ideas repeat. Rated 1 to 5: those left ${rated.open.spread.join(', ')} (mean ${rated.open.mean}); those chosen ${rated.chosen.spread.join(', ')} (${rated.chosen.mean}); without an aim ${rated.withoutAnAim.spread.join(', ')} (${rated.withoutAnAim.mean}). $${cost.total.toFixed(2)}.`);
    return null;
  }
  const through = runs.filter((r) => r.outcome !== 'ended' && typeof r.rating === 'number');
  const scores = numbers(through.map((r) => r.rating));
  const doe = doeRatings(plan.level, plan.tier, MODELS.checker).filter((r) => r.kind === 'tossup').map((r) => r.score);
  const expected = expectedRating(through, reference);
  const hard = scores.filter((x) => x >= 4).length;
  const own = records.filter((r) => r.made.run === name && r.place && r.status !== 'rejected' && r.question.kind === 'tossup');
  const ended: Record<string, number> = {};
  for (const r of runs) if (r.ended) ended[r.ended.stage] = (ended[r.ended.stage] ?? 0) + 1;
  const summary = {
    about: 'The toss-up slots of a run\'s plan filled again with the instructions of the date below, as far as the rating (scripts/gen/trials/tossups.ts), beside DOE\'s late toss-ups and the run\'s own as the same rater scored them. The text screen and the solver were the model on this computer. The questions are unreleased and are not in this file.',
    name,
    run: new Date().toISOString().slice(0, 10),
    prompts: { ideas: IDEAS_PROMPT, write: WRITE_PROMPT, rate: RATE_PROMPT },
    /** The shares of plain ideas and of deep ones rated 3; the rest are to be rated 4. */
    mix: AIMS[plan.tier],
    slots: runs.length,
    triedAgain: firsts.filter((r) => r.outcome === 'ended').length,
    ideas: { proposed: ideas.length, repeats, rated },
    fellOut: ended,
    through: through.length,
    rating: { mean: mean(scores), doeInThisMix: Math.round(100 * expected) / 100, spread: spread(scores), rated4or5: hard },
    doe: { questions: doe.length, mean: mean(doe), spread: spread(doe) },
    theRunsOwn: { questions: own.length, mean: mean(numbers(own.map(ratingOf))), spread: spread(numbers(own.map(ratingOf))) },
    byReach: by(through, (s) => reachOf(s, aimed.get(s.id))),
    bySubject: by(through, (s) => s.subject),
    byForm: by(through, (s) => s.form),
    bySkill: by(through, (s) => s.skill),
    doubted: runs.filter((r) => r.outcome === 'second-look').length,
    shortened: runs.filter((r) => r.shortened).length,
    stemWords: median(through.map((r) => wordCount(r.written!.draft.question.stem))),
    marks: { meanWithin: Math.abs((mean(scores) ?? 0) - expected) <= RATING_MARGIN, hardWithin: hard <= Math.round(HARD_SHARE * through.length) },
    cost,
  };
  const file = path.join(BANK_DIR, 'trials', `tossups-${name}-${IDEAS_PROMPT.plain}-${WRITE_PROMPT}${args.limit ? `-first-${args.limit}` : ''}.json`);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ summary, results: runs.map((r) => ({ slot: r.slot, outcome: r.outcome, ended: r.ended, rating: r.rating, why: (r.checks.difficulty?.details as { reason?: string } | undefined)?.reason, question: r.written ? asReadWithAnswer(r.written.draft.question) : null, draft: r.written?.draft, reasons: r.written ? { why: r.written.why, working: r.written.working, problem: r.written.problem } : null, findings: r.findings, doubts: r.doubts, ideas: r.ideas, chosen: r.chosen })) }, null, 1)}\n`);
  console.log(`\n${through.length} of ${runs.length} toss-ups came through (${JSON.stringify(ended)}). Mean rating ${summary.rating.mean}; DOE's in this mix ${summary.rating.doeInThisMix}; the run's own ${summary.theRunsOwn.mean}.`);
  console.log(`  Rated 1 to 5: ${summary.rating.spread.join(', ')}; DOE's ${doe.length}: ${summary.doe.spread.join(', ')}. Ideas repeating: ${summary.ideas.repeats} of ${summary.ideas.proposed}. Ideas rated ${rated.open.mean} on average, those written ${rated.chosen.mean}, and without an aim ${rated.withoutAnAim.mean}.`);
  console.log(`  Median stem ${summary.stemWords} words, ${summary.shortened} shortened, ${summary.doubted} doubted. Marks: ${JSON.stringify(summary.marks)}. $${summary.cost.total.toFixed(2)}.\n  The questions are in ${file}`);
  if (!args.limit) console.log(`Summary: ${path.relative(process.cwd(), writeSummary(`tossups.${name}`, summary))}`);
  return summary;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  trial(async () => {
    const i = process.argv.indexOf('--name');
    const name = i >= 0 ? process.argv[i + 1] : undefined;
    if (!name) throw new Error('--name says which run’s slots to fill again.');
    await tossupTrial(name, trialArgs({ model: '', mode: 'live' }));
  });
}
