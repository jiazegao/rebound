/**
 * Making rounds, end to end (plan steps 1 to 9):
 *
 *   plan → news items → the flow → refills → assembly → ledger → packet and review page
 *
 *   npx tsx scripts/gen/round.ts --name hs-late-1 [--level hs] [--tier late] [--rounds 1] [--seed <n>] [--budget 10]
 *   npx tsx scripts/gen/round.ts --name hs-late-1 --pairs 6      (only the first six pairs of the first round: a paid try)
 *
 * A name is a run. Its plan is written down the first time, news items and all, and every reply is kept, so the same
 * command picks up a run that was stopped, and asks only for what is missing. A finished run is left alone: its rounds
 * may be with a reviewer, and code that has changed since could come to other questions. `--repeat` goes over it again.
 * `--budget` is what the run may spend in all. The run remembers it, for this command and for revise.ts.
 * Its seed comes from its name unless one is given, so that no two runs are planned with the same slots.
 *
 * **Refills.** A slot whose question fell out is tried again: first with the spare idea its writer gave, then with new
 * ideas in an easier form, then once more on another topic (an Energy slot takes another news item each time). The
 * writer is told which answers have been tried. One spare question is made besides for each category that the bank has
 * no approved spare in, for the assembly to swap in and the reviewer to fall back on.
 *
 * **Two rounds** are made one after the other: the second is screened against the first, as every draft is against
 * the library, the bank and the drafts before it.
 *
 * What a reviewer changes or rejects is put right by revise.ts, which fills a round again with `fillRound`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORE_SUBJECTS, LETTERS, type Letter, type Level } from '../../src/core/schema';
import { assembleRound, doeReference, expectedRating, meanRating, type Assembled, type Candidate, type Reference, type RoundFinding } from './assemble';
import { ownQuestions, usableSpares, usedNews, withRun, type Outcome } from './bank';
import { makeDrafts, type FlowContext, type FlowModels, type OwnQuestion, type SlotRun, type Stage, type StageCost } from './flow';
import { BANK_DIR, LEDGER_FILE, readLedger, writeLedger } from './ledger';
import { loadLibrary } from './library';
import { addUsage, BudgetError, isLocal, LOCAL_MODEL, run, Spend, type ModelApi, type ModelReply, type ModelRequest } from './llm';
import { assignNews, loadNews, openNews } from './news';
import { loadTopicCounts, planRound, TOPIC_LIMIT, topicWeights } from './plan';
import { writeRounds } from './packet';
import { card, listText } from './review';
import { loadSources } from './sources';
import { median, wordCount } from './text';
import { limitOf, purseOf, seeded, seedOf, shuffled, SPEND_FILE, trial } from './trials/common';
import { trialContext } from './trials/writers';
import type { BankRecord, Form, Idea, NewsItem, Slot, Tier } from './types';
import { everyModel } from './workspace';

/**
 * Who does what, as stage C settled it (README.md, "The 5.6 re-test"): Sonnet 5.5 writes, because its questions are
 * as hard as DOE's late rounds; Opus 5.6 checks; Sonnet 5.6 looks for sources, by the user's leave; and Qwen 4, on the
 * user's own computer, solves second.
 */
export const MODELS: FlowModels = {
  writer: 'claude-sonnet-5-5',
  ideaJudge: 'claude-haiku-5-5',
  matcher: 'claude-haiku-5-5',
  checker: 'claude-opus-5-6',
  ideaRater: LOCAL_MODEL,
  full: { secondSolver: LOCAL_MODEL, recompute: 'claude-opus-5-6', source: 'claude-sonnet-5-6', secondLook: 'claude-opus-5-6' },
};

/** The share of clean questions given a second look all the same. */
export const SPOT_SHARE = 0.1;
/** How many times a slot is given new ideas, after its spare one. */
export const NEW_IDEAS = 2;
/** A round is never gone over more often than this, whatever is still missing. */
const MOST_PASSES = 7;

/**
 * How hard the toss-ups' ideas should be, as shares of a round: this many rated 2, this many rated 3, and the rest
 * rated 4. Those rated 2 are plain ones, and the others deep (steps/brief.ts, `Reach`).
 *
 * The late shares are set by what came of them (trials/tossups.ts): questions from plain ideas are rated 1.8 on average
 * and those from deep ideas of the right rating 2.9, so half of each comes to DOE's 2.4. At three in five plain, and with
 * easy ideas let into the deep slots, 44 toss-ups came to 2.0. The early shares have not been tried: of 42 of DOE's
 * early toss-ups 79% are rated 1 or 2, and 19% are rated 3.
 */
export const AIMS: Record<Tier, { easy: number; middle: number }> = { late: { easy: 0.5, middle: 0.3 }, early: { easy: 0.8, middle: 0.2 } };
/** The aim of a toss-up that is a spare, and of any question that has to be easier than the one it replaces. */
export const EASY = 2;
/** The aim of one that has to be harder. */
export const HARD = 4;

/** The rating each toss-up's idea is chosen for (flow.ts, `aim`): a round's shares, dealt out with a seed. Bonuses have matched DOE's without one. */
export function aimsFor(slots: readonly Slot[], seed: string): Map<string, number> {
  const tossups = shuffled(slots.filter((s) => s.kind === 'tossup'), seeded(seedOf(seed)));
  const share = AIMS[slots[0]?.tier ?? 'late'];
  const easy = Math.round(share.easy * tossups.length);
  const middle = Math.round(share.middle * tossups.length);
  return new Map(tossups.map((s, i) => [s.id, i < easy ? EASY : i < easy + middle ? 3 : 4]));
}

export interface RoundOptions {
  name: string;
  level: Level;
  tier: Tier;
  rounds: number;
  seed: number;
  /** Only the first so many pairs of the first round, with no spares: a small run to see what a question costs. */
  pairs?: number;
}

/* ------------------------------------------------------------------ */
/* The plan                                                            */
/* ------------------------------------------------------------------ */

/** A run's plan as it is written down: slots with their news items, and the items given to refilled slots later on. */
export interface RunPlan {
  name: string;
  level: Level;
  tier: Tier;
  seed: number;
  rounds: Array<{ round: number; slots: Slot[]; spares: Slot[] }>;
  /** Items given to refilled Energy slots, by pass and slot, so that a repeated run gives them again. */
  refills: Record<string, string>;
  /** When the run was put right after each of its reviews (revise.ts). */
  revisions?: string[];
  /** What it may spend in all, in dollars, when a limit of its own was agreed on (`limitOf`). */
  limit?: number;
}

/**
 * The spare questions of a round: one for each category, toss-ups and bonuses by turns, so that two rounds have one
 * of each. Their slots are drawn from another round's plan, on topics this round has room for.
 */
export function spareSlots(round: number, slots: readonly Slot[], from: readonly Slot[]): Slot[] {
  return CORE_SUBJECTS.flatMap((subject, i) => {
    const kind = (i + round) % 2 ? 'tossup' : 'bonus';
    const pool = from.filter((s) => s.subject === subject && s.kind === kind);
    const room = (s: Slot) => slots.filter((x) => x.topic === s.topic).length < TOPIC_LIMIT;
    const slot = pool.find(room) ?? pool[0];
    return slot ? [{ ...slot, id: `${round}s${slot.id}` }] : [];
  });
}

/** `stock` are the categories the bank has an approved spare in: no new one is made for them. */
export function planRun(options: RoundOptions, news: readonly NewsItem[], used: ReadonlySet<string>, context: Pick<ReturnType<typeof trialContext>, 'checks'>, today?: string, stock: ReadonlySet<string> = new Set()): RunPlan {
  const { name, level, tier, seed } = options;
  const topicCounts = loadTopicCounts(level);
  const byId = new Map(news.map((n) => [n.id, n]));
  const gone = new Set(used);
  const rounds = Array.from({ length: options.rounds }, (_, r) => {
    const draw = (s: number) => planRound({ level, tier, seed: s, profile: context.checks.profile, topicCounts }).slots;
    const slots = draw(seed + r).map((s) => ({ ...s, id: `${r + 1}${s.id}` }));
    const spares = spareSlots(r + 1, slots, draw(seed + 1000 + r)).filter((s) => !stock.has(s.subject));
    const open = () => openNews(news, gone, today);
    const given = assignNews(slots, open(), byId);
    for (const s of given) if (s.newsId) gone.add(s.newsId);
    // The spare Energy question is no part of the round's variety yet: any open item will do.
    const spared = assignNews(spares, open(), byId);
    for (const s of spared) if (s.newsId) gone.add(s.newsId);
    return { round: r + 1, slots: given, spares: spared };
  });
  return { name, level, tier, seed, rounds, refills: {} };
}

/** The form a slot is given when its own has not worked: a list becomes a plain question, and a choice and a short answer change places. A calculation keeps to a short answer. */
export function easierForm(slot: Slot, letters: ReadonlyMap<Letter, number>): Pick<Slot, 'form' | 'letter'> {
  const next: Form = slot.form === 'short_answer' && slot.skill !== 'computation' ? 'multiple_choice' : 'short_answer';
  if (next !== 'multiple_choice') return { form: next };
  const letter = [...LETTERS].sort((a, b) => (letters.get(a) ?? 0) - (letters.get(b) ?? 0))[0]!;
  return { form: next, letter };
}

/** Another topic of the slot's category, the one DOE asks most among those with room in the round that were not tried. */
export function anotherTopic(slot: Slot, round: readonly Slot[], tried: ReadonlySet<string>, topicCounts: Readonly<Record<string, number>>): string {
  const used = (topic: string) => round.filter((s) => s.id !== slot.id && s.topic === topic).length;
  const open = topicWeights(slot.subject, topicCounts).filter((t) => !tried.has(t.topic) && used(t.topic) < TOPIC_LIMIT);
  return open.sort((a, b) => used(a.topic) - used(b.topic) || b.weight - a.weight || a.topic.localeCompare(b.topic))[0]?.topic ?? slot.topic;
}

/* ------------------------------------------------------------------ */
/* A round                                                             */
/* ------------------------------------------------------------------ */

export type Send = (pass: string, stage: Stage, model: string, prompt: string, requests: ModelRequest[], expectedOutputTokens: number) => Promise<Map<string, ModelReply>>;

export interface Tools {
  context: ReturnType<typeof trialContext>;
  models: FlowModels;
  news: readonly NewsItem[];
  records: readonly BankRecord[];
  reference: Reference | null;
  send: Send;
  /** Keep the plan: called when a refill has been given a news item. */
  keep: (plan: RunPlan) => void;
  log: (line: string) => void;
  today?: string;
}

/** What one pass over some slots did, in counts and dollars. */
export interface Pass {
  pass: number;
  slots: number;
  passed: number;
  /** Where the others fell out, by stage. */
  ended: Record<string, number>;
  spotChecks: number;
  secondLooks: number;
  mended: number;
  costs: Partial<Record<Stage, StageCost>>;
}

export interface MadeRound {
  round: number;
  slots: Slot[];
  assembled: Assembled;
  passes: Pass[];
  /** Every try at every slot, in order. */
  runs: SlotRun[];
}

const passOf = (pass: number, runs: readonly SlotRun[], costs: Pass['costs']): Pass => {
  const ended: Record<string, number> = {};
  for (const r of runs) if (r.ended) ended[r.ended.stage] = (ended[r.ended.stage] ?? 0) + 1;
  return { pass, slots: runs.length, passed: runs.filter((r) => r.outcome === 'passed').length, ended, spotChecks: runs.filter((r) => r.spotCheck).length, secondLooks: runs.filter((r) => r.checks['second-look'] || r.before).length, mended: runs.filter((r) => r.before).length, costs };
};

interface SlotState {
  /** The slot as it is asked now: its form, topic and news item change as it is refilled. */
  slot: Slot;
  spareIdea?: Idea;
  newIdeas: number;
  /** Answers tried and lost, which the writer is told to leave alone. */
  avoid: string[];
  /** How hard a toss-up's idea should be. */
  aim?: number;
  /** Asked for again because the round's mean rating is off: the aim its new ideas are given, a bonus's too. */
  wanted?: number;
  topics: Set<string>;
}

/** A round that is filled again after a review (revise.ts): what is left of it, and what has been tried. */
export interface Standing {
  /** The questions that keep their places, each named by the slot it is in. */
  kept: readonly Candidate[];
  /** Keeps this filling's replies apart from those the run was made with. */
  tag: string;
  /** Answers that are used up, by slot: those of the questions the slot has lost. */
  avoid: ReadonlyMap<string, readonly string[]>;
}

/**
 * Fill one round: every slot, the refills, and the assembly. `leftOver` are spare questions of the run's earlier rounds.
 *
 * With `standing` the round has been made before, and only what it is missing is written, after the spares have filled
 * what they can. No new spares are made then, and a rule of the round that is still broken is reported and not refilled:
 * a person has read the questions that stand, and each new one is another to read.
 */
export async function fillRound(plan: RunPlan, at: number, options: RoundOptions, tools: Tools, earlier: readonly OwnQuestion[], leftOver: readonly Candidate[], runOf: Map<Candidate, SlotRun>, standing?: Standing): Promise<MadeRound> {
  const { context, models, reference, log } = tools;
  const planned = plan.rounds[at]!;
  const small = options.pairs !== undefined;
  const slots = small ? planned.slots.slice(0, 2 * options.pairs!) : planned.slots;
  const newsById = new Map(tools.news.map((n) => [n.id, n]));
  const topicCounts = loadTopicCounts(plan.level);
  const aims = aimsFor(planned.slots, `${plan.name}/r${planned.round}/aims`);
  const state = new Map<string, SlotState>([...slots, ...(small || standing ? [] : planned.spares)].map((slot) => standing?.kept.find((c) => c.slot.id === slot.id)?.slot ?? slot).map((slot) => [slot.id, { slot, newIdeas: 0, avoid: [...(standing?.avoid.get(slot.id) ?? [])], topics: new Set([slot.topic]), ...(slot.kind === 'tossup' ? { aim: aims.get(slot.id) ?? EASY } : {}) }]));
  const tag = standing ? `${standing.tag}-` : '';
  const mine: Candidate[] = [...(standing?.kept ?? [])];
  const runs: SlotRun[] = [];
  const passes: Pass[] = [];

  const candidate = (r: SlotRun): Candidate => {
    const { judgment, slot } = r;
    const match = judgment?.relation === 'template' ? context.byId.get(judgment.match) : undefined;
    const c: Candidate = { id: `${slot.id}-${tag}p${passes.length + 1}`, slot, draft: r.written!.draft, rating: r.rating ?? null, area: (slot.newsId && newsById.get(slot.newsId)?.area) || slot.topic, ...(match ? { template: { id: judgment!.match, stem: match.stem } } : {}) };
    runOf.set(c, r);
    return c;
  };
  // The questions of the other rounds. A spare of an earlier round may still be placed in this one, so it is no rival of itself.
  const elsewhere = earlier.filter((o) => !leftOver.some((c) => c.id === o.id)).map((o) => o.question);
  const assemble = (withSpares: boolean) => assembleRound(slots, [...mine.filter((c) => withSpares || slots.some((s) => s.id === c.slot.id)), ...(withSpares ? leftOver : [])], elsewhere, context.checks, reference);

  let assembled = assemble(true);
  let todo = standing ? assembled.empty.map((s) => s.id) : [...state.keys()];
  for (let pass = 1; pass <= MOST_PASSES && todo.length; pass++) {
    const start = new Map<string, Idea>();
    for (const id of todo) {
      const s = state.get(id)!;
      if (pass > 1 && s.spareIdea) {
        start.set(id, s.spareIdea);
        delete s.spareIdea;
      } else if (pass > 1) refill(s, pass);
      // The item the slot was planned with went into the question it has lost.
      else if (standing) freshItem(s, pass);
    }
    const asked = todo.map((id) => state.get(id)!.slot);
    log(`Round ${planned.round}, pass ${pass}: ${asked.length} slots${start.size ? `, ${start.size} from a spare idea` : ''}.`);
    const flow: FlowContext = {
      ...context,
      sources: loadSources(),
      news: newsById,
      others: [...earlier, ...mine.map((c) => ({ id: c.id, question: c.draft.question, topic: c.slot.topic }))],
      ...(small && pass === 1 ? { round: planned.slots } : {}),
      start,
      avoid: new Map(todo.map((id) => [id, state.get(id)!.avoid])),
      // Not in a try of the first pairs: the whole round would spread the keys otherwise, and pay for those checks again.
      ...(small ? {} : { letters: [...assembled.placed].flatMap(([id, c]) => (todo.includes(id) ? [] : (c.draft.question.answerLetter ?? []))) }),
      aim: (slot) => state.get(slot.id)?.aim,
      // While there are tries left. The last one takes the nearest idea there is.
      insist: (slot) => state.get(slot.id)!.newIdeas < NEW_IDEAS,
      spotCheck: (slot) => seeded(seedOf(`${plan.name}/${slot.id}/spot`))() < SPOT_SHARE,
      salt: `${plan.name}/${tag}r${planned.round}/p${pass}`,
      send: (stage, model, prompt, requests, expected) => tools.send(`${tag}r${planned.round}-p${pass}`, stage, model, prompt, requests, expected),
    };
    const result = await makeDrafts(asked, models, flow);
    for (const r of result.runs) {
      runs.push(r);
      const s = state.get(r.slot.id)!;
      if (r.spare) s.spareIdea = r.spare;
      if (r.outcome === 'passed') mine.unshift(candidate(r));
      else s.avoid.push(...r.ideas.map((i) => i.idea.answer), ...(r.written ? [r.written.draft.question.answer] : []));
    }
    const report = passOf(pass, result.runs, result.costs);
    passes.push(report);
    log(`  ${report.passed} of ${report.slots} came through${Object.keys(report.ended).length ? `; fell out: ${Object.entries(report.ended).map(([stage, n]) => `${n} at ${stage}`).join(', ')}` : ''}. $${Object.values(result.costs).reduce((a, c) => a + c.cost, 0).toFixed(2)}.`);

    const more = (id: string) => !!state.get(id)?.spareIdea || (state.get(id)?.newIdeas ?? NEW_IDEAS) < NEW_IDEAS;
    // First every slot without a question of its own; then, once the spares have done what they can, a slot whose question breaks a rule of the round.
    todo = assemble(!!standing).empty.map((s) => s.id).filter(more);
    // At least one spare is kept for each category, so a spare that came to nothing is tried again when its category has no other.
    if (!small && !standing) for (const s of planned.spares) if (![...mine, ...leftOver].some((c) => c.slot.subject === s.subject && !slots.some((x) => x.id === c.slot.id)) && more(s.id)) todo.push(s.id);
    assembled = assemble(true);
    if (todo.length === 0 && !standing) {
      const broken = assembled.findings.filter((f) => f.level === 'error' && f.slots).flatMap((f) => {
        if (!f.wanted) return f.slots!.filter(more).slice(0, 1);
        // Harder or easier questions come of new ideas: the spare one was chosen for the aim that has just missed.
        const ids = f.slots!.filter((id) => state.get(id)!.newIdeas < NEW_IDEAS).slice(0, f.needed);
        for (const id of ids) {
          const s = state.get(id)!;
          delete s.spareIdea;
          s.wanted = f.wanted === 'harder' ? HARD : EASY;
        }
        return ids;
      });
      todo = [...new Set(broken)];
      if (todo.length) log(`  Still against the round's rules: ${assembled.findings.filter((f) => f.level === 'error').map((f) => f.code).join(', ')}.`);
    }
  }
  return { round: planned.round, slots, assembled, passes, runs };

  /** Give a slot another form, then another topic, and an Energy slot another news item, before it is asked for new ideas. */
  function refill(s: SlotState, pass: number): void {
    s.newIdeas += 1;
    const round = slots.map((x) => state.get(x.id)!.slot);
    const letters = new Map<Letter, number>();
    for (const x of round) if (x.letter) letters.set(x.letter, (letters.get(x.letter) ?? 0) + 1);
    const { letter: _letter, ...bare } = s.slot;
    s.slot = { ...bare, ...easierForm(s.slot, letters) };
    if (s.wanted !== undefined) s.aim = s.wanted;
    if (s.slot.subject === 'energy') freshItem(s, pass);
    else if (s.newIdeas > 1) s.slot = { ...s.slot, topic: anotherTopic(s.slot, round, s.topics, topicCounts) };
    s.topics.add(s.slot.topic);
  }

  /** Give an Energy slot a news item that no question has had, and write down which, so that a repeated run gives it again. */
  function freshItem(s: SlotState, pass: number): void {
    if (s.slot.subject !== 'energy') return;
    const { newsId: _newsId, ...without } = s.slot;
    const key = `${tag}r${planned.round}-p${pass}/${s.slot.id}`;
    const kept = slots.map((x) => state.get(x.id)!.slot).filter((x) => x.subject === 'energy' && x.id !== s.slot.id);
    const taken = new Set([...usedNews(tools.records, plan.name), ...plan.rounds.flatMap((r) => [...r.slots, ...r.spares]).flatMap((x) => (x.newsId ? [x.newsId] : [])), ...Object.values(plan.refills)]);
    const again = plan.refills[key] ? newsById.get(plan.refills[key]!) : undefined;
    s.slot = again ? { ...without, newsId: again.id, topic: again.topic ?? s.slot.topic } : assignNews([without], openNews(tools.news, taken, tools.today), newsById, kept)[0]!;
    if (!again) {
      plan.refills[key] = s.slot.newsId!;
      tools.keep(plan);
    }
    s.topics.add(s.slot.topic);
  }
}

/* ------------------------------------------------------------------ */
/* A run                                                               */
/* ------------------------------------------------------------------ */

export interface MadeRun {
  plan: RunPlan;
  rounds: MadeRound[];
  /** What became of every question that was written. */
  outcomes: Outcome[];
}

/** The rounds of a run, one after the other: each is screened against those before it. */
export async function makeRounds(plan: RunPlan, options: RoundOptions, tools: Tools): Promise<MadeRun> {
  const runOf = new Map<Candidate, SlotRun>();
  const bank = ownQuestions(tools.records, plan.name);
  const rounds: MadeRound[] = [];
  const outcomes = new Map<SlotRun, Outcome>();
  const before = new Map<string, OwnQuestion>();
  let leftOver: Candidate[] = [];
  for (let at = 0; at < (options.pairs === undefined ? plan.rounds.length : 1); at++) {
    const made = await fillRound(plan, at, options, tools, [...bank, ...before.values()], leftOver, runOf);
    rounds.push(made);
    for (const run of made.runs) outcomes.set(run, { run, status: run.outcome === 'passed' ? 'spare' : 'rejected' });
    for (const [slot, c] of made.assembled.placed) outcomes.set(runOf.get(c)!, { run: runOf.get(c)!, status: 'placed', place: { round: `${plan.name}-${made.round}`, slot: slot.replace(/^\d+/, '') } });
    // What the next round is screened against: every question kept so far, each once.
    for (const c of [...made.assembled.placed.values(), ...made.assembled.spares]) before.set(c.id, { id: c.id, question: c.draft.question, topic: c.slot.topic });
    leftOver = made.assembled.spares;
  }
  return { plan, rounds, outcomes: [...outcomes.values()] };
}

const cents = (x: number) => Math.round(x * 10_000) / 10_000;

const KEY_CHECKS = ['solve', 'solve-2', 'compute', 'source'] as const;

/**
 * Which of the key's checks doubted what, and what became of it: for each check, all it doubted and what it alone did.
 * "Upheld" is a doubt the second look found groundless, so for the second solver "alone" says what it caught that the
 * first did not.
 */
export function doubtsBy(runs: readonly SlotRun[]) {
  const none = () => ({ questions: 0, upheld: 0, mended: 0, dropped: 0 });
  const out = Object.fromEntries(KEY_CHECKS.map((c) => [c, { all: none(), alone: none() }])) as Record<(typeof KEY_CHECKS)[number], { all: ReturnType<typeof none>; alone: ReturnType<typeof none> }>;
  for (const r of runs) {
    // The first time through: a mended question's later checks are about other words.
    const checks = r.before?.checks ?? r.checks;
    const doubting = KEY_CHECKS.filter((c) => checks[c] && !checks[c]!.passed);
    const end = r.outcome !== 'passed' ? 'dropped' : r.before ? 'mended' : 'upheld';
    for (const c of doubting) for (const row of doubting.length === 1 ? [out[c].all, out[c].alone] : [out[c].all]) {
      row.questions += 1;
      row[end] += 1;
    }
  }
  return out;
}

/** What each stage came to over several passes: calls, tokens and dollars. */
export function stageTotals(costs: ReadonlyArray<Pass['costs']>) {
  const stages: Record<string, { model: string; calls: number; inputTokens: number; outputTokens: number; searches: number; cost: number; refusals?: Record<string, number> }> = {};
  for (const pass of costs) {
    for (const [stage, c] of Object.entries(pass)) {
      const s = (stages[stage] ??= { model: c.model, calls: 0, inputTokens: 0, outputTokens: 0, searches: 0, cost: 0 });
      const usage = addUsage(c.usage, { input: 0, output: 0, thinking: 0, cacheRead: 0, cacheWrite: 0, searches: 0 });
      s.calls += c.calls;
      s.inputTokens += usage.input + usage.cacheRead + usage.cacheWrite;
      s.outputTokens += usage.output;
      s.searches += usage.searches;
      s.cost = cents(s.cost + c.cost);
      for (const [category, n] of Object.entries(c.refusals)) s.refusals = { ...(s.refusals ?? {}), [category]: (s.refusals?.[category] ?? 0) + n };
    }
  }
  return stages;
}

/** The mean rating of some questions beside DOE's in the same mix, for toss-ups and for bonuses. */
export function ratingByKind(placed: readonly Candidate[], reference: Reference | null) {
  const two = (x: number | null) => (x === null ? null : Math.round(100 * x) / 100);
  const of = (kind: 'tossup' | 'bonus') => {
    const mine = placed.filter((c) => c.slot.kind === kind);
    return { ours: two(meanRating(mine)), doe: reference && mine.length ? two(expectedRating(mine, reference)) : null, hard: mine.filter((c) => (c.rating ?? 0) >= 4).length };
  };
  return { tossup: of('tossup'), bonus: of('bonus') };
}

/** What a run did, in counts and dollars: nothing in it says what a question is about. */
export function summarize(made: MadeRun, reference: Reference | null) {
  const placed = made.rounds.flatMap((r) => [...r.assembled.placed.values()]);
  const stages = stageTotals(made.rounds.flatMap((r) => r.passes.map((p) => p.costs)));
  const cost = Object.values(stages).reduce((a, s) => a + s.cost, 0);
  const runs = made.rounds.flatMap((r) => r.runs);
  const written = runs.filter((r) => r.written);
  const kept = made.outcomes.filter((o) => o.status !== 'rejected').length;
  const ended: Record<string, number> = {};
  for (const r of runs) if (r.ended) ended[r.ended.stage] = (ended[r.ended.stage] ?? 0) + 1;
  const spot = runs.filter((r) => r.spotCheck);
  return {
    name: made.plan.name,
    level: made.plan.level,
    tier: made.plan.tier,
    rounds: made.rounds.map((r) => {
      const cs = [...r.assembled.placed.values()];
      const mean = meanRating(cs);
      const words = (kind: 'tossup' | 'bonus') => median(cs.filter((c) => c.slot.kind === kind).map((c) => wordCount(c.draft.question.stem)));
      return { round: r.round, placed: cs.length, of: r.slots.length, passes: r.passes.length, findings: r.assembled.findings.map(({ level, code, message }: RoundFinding) => ({ level, code, message })), meanRating: mean === null ? null : Math.round(100 * mean) / 100, ratingByKind: ratingByKind(cs, reference), doeMean: reference ? Math.round(100 * expectedRating(cs, reference)) / 100 : null, stemWords: { tossup: words('tossup'), bonus: words('bonus') } };
    }),
    ideas: { proposed: runs.reduce((a, r) => a + r.ideas.length, 0), repeats: runs.reduce((a, r) => a + r.ideas.filter((i) => i.relation === 'same' || i.relation === 'reversed').length, 0) },
    tries: runs.length,
    written: written.length,
    repaired: written.filter((r) => r.repaired).length,
    shortened: written.filter((r) => r.shortened).length,
    fellOut: ended,
    doubted: runs.filter((r) => r.before?.doubts.length || r.doubts.length).length,
    doubtsBy: doubtsBy(runs),
    secondLooks: { made: stages['second-look']?.calls ?? 0, mended: runs.filter((r) => r.before).length, mendedAndKept: runs.filter((r) => r.before && r.outcome === 'passed').length },
    spotChecks: { made: spot.length, keyWrong: spot.filter((r) => r.ended?.reason.startsWith('The key is wrong')).length, ambiguous: spot.filter((r) => r.before || r.ended?.reason.startsWith('Ambiguous')).length },
    kept: { placed: placed.length, spares: kept - placed.length },
    cost: { total: cents(cost), perKept: kept ? cents(cost / kept) : null, stages },
  };
}

/** Save a run's records, its packets and its review page. Returns the folder. */
function finish(made: MadeRun, records: readonly BankRecord[], summary: unknown, at: string): string {
  const ledger = withRun(records, made.outcomes, { run: made.plan.name, writer: MODELS.writer, at });
  writeLedger(ledger);
  const dir = path.join(BANK_DIR, 'rounds', made.plan.name);
  mkdirSync(dir, { recursive: true });
  writeRounds(dir, made.plan, ledger);
  writeFileSync(path.join(dir, 'summary.json'), `${JSON.stringify(summary, null, 1)}\n`);
  return dir;
}

/** A `Send` that keeps each stage's replies in the run's folder, under one spending limit, and stops the run when calls go missing. */
export function sender(name: string, api: ModelApi, spend: Spend, mode: 'live' | 'batch', log: (line: string) => void, concurrency = 8): Send {
  return async (pass, stage, model, prompt, requests, expected) => {
    const tools = requests.some((r) => r.search || r.code);
    const options = { dir: path.join(BANK_DIR, 'runs', name, pass, `${stage}-${model}-${prompt}`), mode: isLocal(model) || tools ? ('live' as const) : mode, spend, expectedOutputTokens: expected, concurrency: isLocal(model) ? 1 : concurrency, pollMs: 30_000, fallback: true, log: (line: string) => log(`    ${stage}: ${line}`) };
    const missing = (replies: Map<string, ModelReply>) => requests.filter((r) => !replies.get(r.id) || replies.get(r.id)!.outcome === 'error');
    let replies = await run(api, requests, options);
    // A call that failed is tried once more. A slot must not be lost because a service was busy.
    if (missing(replies).length) replies = await run(api, requests, options);
    const lost = missing(replies);
    if (lost.some((r) => replies.get(r.id)?.note?.startsWith('Not sent'))) throw new BudgetError(`The $${spend.limit.toFixed(2)} limit was reached at the "${stage}" stage ($${spend.total().toFixed(2)} spent). What is done is kept: the same command goes on from here with more money.`);
    if (lost.length > 2 && lost.length > requests.length / 10) throw new Error(`${lost.length} of ${requests.length} calls failed at the "${stage}" stage (${replies.get(lost[0]!.id)?.note ?? 'no reply'}). What is done is kept: run the same command again to go on.`);
    return replies;
  };
}

export async function main(argv = process.argv.slice(2), api: ModelApi = everyModel()): Promise<ReturnType<typeof summarize>> {
  const value = (name: string, fallback: string) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 && argv[i + 1] ? argv[i + 1]! : fallback;
  };
  const whole = (name: string, fallback: string) => {
    const n = Number(value(name, fallback));
    if (!Number.isInteger(n) || n < 1) throw new Error(`--${name} is a whole number.`);
    return n;
  };
  const name = value('name', '');
  if (!/^[a-z0-9][a-z0-9-]{0,30}$/.test(name)) throw new Error('--name is needed: small letters, digits and dashes, such as hs-late-1. It is what the run is kept under.');
  const mode = value('mode', 'live') === 'batch' ? 'batch' : 'live';
  const options: RoundOptions = { name, level: value('level', 'hs').toLowerCase() === 'ms' ? 'MS' : 'HS', tier: value('tier', 'late') === 'early' ? 'early' : 'late', rounds: whole('rounds', '1'), seed: whole('seed', String(1 + (seedOf(`seed/${name}`) % 1_000_000))), ...(argv.includes('--pairs') ? { pairs: whole('pairs', '') } : {}) };
  const log = (line: string) => console.log(line);

  if (options.pairs === undefined && existsSync(path.join(BANK_DIR, 'rounds', name, 'summary.json')) && !argv.includes('--repeat')) {
    throw new Error(`The run "${name}" is finished: its rounds are in ${path.join(BANK_DIR, 'rounds', name)}. Use another name for new rounds, or --repeat to go over this one again, which is free unless the code has changed and may then change its questions.`);
  }
  const records = readLedger(LEDGER_FILE);
  // Said before anything is asked: withRun would refuse it too, after the money is spent.
  if (options.pairs === undefined && records.some((r) => r.made.run === name && r.review)) throw new Error(`The run "${name}" has been reviewed, so it is not gone over again. npm run gen:revise -- --name ${name} puts right what the reviewer changed or rejected.`);
  const context = trialContext(loadLibrary(), options.level);
  const news = loadNews();
  const file = path.join(BANK_DIR, 'runs', name, 'plan.json');
  const keep = (plan: RunPlan) => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(plan, null, 1)}\n`);
  };
  let plan: RunPlan;
  if (existsSync(file)) {
    plan = JSON.parse(readFileSync(file, 'utf8')) as RunPlan;
    if (plan.level !== options.level || plan.tier !== options.tier || plan.seed !== options.seed || plan.rounds.length !== options.rounds) throw new Error(`The run "${name}" was planned as ${plan.rounds.length} ${plan.level} ${plan.tier} round(s) from seed ${plan.seed}. Ask for the same again, or use another name.`);
  } else {
    const stock = usableSpares({ name, level: options.level, tier: options.tier }, records, context.checks);
    plan = planRun(options, news, usedNews(records), context, undefined, new Set(stock.map((r) => r.question.subject)));
    keep(plan);
    if (stock.length) log(`The bank has ${stock.length} approved spares, so new ones are made for ${plan.rounds[0]!.spares.length} categories only.`);
  }
  const reference = doeReference(options.level, options.tier, MODELS.checker, context.checks.profile);
  const spend = new Spend(SPEND_FILE, limitOf(plan, value('budget', '')), purseOf(name).name);
  keep(plan);
  log(`${name}: ${options.pairs ? `the first ${options.pairs} pairs of a round` : `${plan.rounds.length} round(s)`}, ${options.level} ${options.tier}, ${mode}. Spent on it so far: $${spend.total().toFixed(2)} of its $${spend.limit.toFixed(2)} limit.`);
  const before = spend.total();
  const made = await makeRounds(plan, options, { context, models: MODELS, news, records, reference, keep, log, send: sender(name, api, spend, mode, log) });
  const summary = summarize(made, reference);
  for (const r of summary.rounds) log(`\nRound ${r.round}: ${r.placed} of ${r.of} slots filled in ${r.passes} passes. Mean rating: toss-ups ${r.ratingByKind.tossup.ours ?? '—'} (DOE's in this mix ${r.ratingByKind.tossup.doe ?? '—'}), bonuses ${r.ratingByKind.bonus.ours ?? '—'} (${r.ratingByKind.bonus.doe ?? '—'}). Stems: ${r.stemWords.tossup} and ${r.stemWords.bonus} words.${r.findings.length ? `\n  ${r.findings.map((f) => `${f.level}: ${f.message}`).join('\n  ')}` : ' No rule of a round is broken.'}`);
  log(`\n${summary.kept.placed} placed and ${summary.kept.spares} spare, from ${summary.written} written. $${summary.cost.total.toFixed(2)} in all, ${((summary.cost.perKept ?? 0) * 100).toFixed(1)} cents a kept question. This call spent $${(spend.total() - before).toFixed(2)}; the run stands at $${spend.total().toFixed(2)}.`);
  // A small try is measured and not kept: its slots are the first of the full run, which comes to the same questions again.
  // It can be read all the same, before the rest is paid for.
  if (options.pairs !== undefined) {
    const tried = withRun(records, made.outcomes, { run: name, writer: MODELS.writer, at: new Date().toISOString() }).filter((r) => r.made.run === name && r.place);
    const text = path.join(BANK_DIR, 'runs', name, 'first-pairs.txt');
    writeFileSync(text, `${tried.map((r) => listText(card(r, 'Round 1', (id) => context.byId.get(id)))).join('\n\n')}\n`);
    log(`To read them: ${text}`);
  } else log(`Packets and review page: ${finish(made, records, summary, new Date().toISOString())}`);
  return summary;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) trial(async () => void (await main()));
