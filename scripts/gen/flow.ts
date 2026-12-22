/**
 * From slots to checked questions: plan steps 2 to 8. Each stage sends every slot's request together, so a stage can
 * go as one batch, and what a stage finds decides what the next one asks.
 *
 *   ideas → idea screen → write → house-style checks (one repair) → text screen → the key's checks → rating
 *
 * How hard a question is comes from its idea, so a slot can be given an aim (`aim`): the rating its idea should have.
 * The aim says which instructions the writer gets (steps/brief.ts, `Reach`). A model on this computer then rates every
 * idea the screen left, for nothing, and the one nearest the aim is written. Where the slot insists on its aim
 * (`insist`), an idea on the wrong side of it is no idea: the slot falls out, and is asked for new ones.
 *
 * The key's checks are in verify.ts: two blind solvers, the recomputation or the source, and the second look for
 * whatever they doubt. A question it calls ambiguous is mended once, and goes through the checks again.
 *
 * A slot's draft either falls out at a stage, with the reason, or comes through. Every check leaves a record on the
 * words it ran on, for the ledger. Without `models.full` the flow stops at one blind solver, as stage B's trials did,
 * and a draft with a doubt on it is marked for a second look that is not made.
 *
 * Filling the slots that fall out, and putting a round together, are round.ts and assemble.ts.
 */
import type { Letter, Question } from '../../src/core/schema';
import { checkQuestion, hasErrors, tidy, type CheckContext, type Finding } from './checks';
import type { LibraryQuestion } from './library';
import { addUsage, modelFamily, NO_USAGE, refusalsIn, type ModelReply, type ModelRequest, type Usage } from './llm';
import { buildIndex, nearCopies, neighbours, TOP, type Query, type SearchIndex } from './search';
import type { SourceLists } from './sources';
import { levelExamples, reachOf, stemLengths, takenAnswers, type Reach } from './steps/brief';
import { ideaQuery, IDEAS_PROMPT, ideasRequest, readIdeas } from './steps/ideas';
import { isRepeat, JUDGE_PROMPT, judgeRequest, judgmentFrom, readJudgment, type Judgment, type Listed, type Relation } from './steps/judge';
import type { Match } from './steps/match';
import { RATE_PROMPT, rateIdeaRequest, rateRequest, readRating, type Anchors } from './steps/rate';
import type { SecondLook } from './steps/second';
import { onOneLine } from './steps/show';
import type { Solution } from './steps/solve';
import type { SourceCheck } from './steps/source';
import { changeRequest, readWritten, repairRequest, spreadKeys, withFixes, WRITE_PROMPT, writeRequest, type WriteContext, type Written } from './steps/write';
import { isNumber, plain, wordCount } from './text';
import type { CheckName, CheckResult, Idea, NewsItem, QuestionText, Slot } from './types';
import { checkKeys, lookAgain, mended, noteCheck } from './verify';

export { otherAnswersToAsk, solverDoubts } from './verify';

export interface FlowModels {
  /** Proposes the ideas and writes the questions. */
  writer: string;
  /** Screens the ideas: a small model, since the text screen catches what it misses. */
  ideaJudge: string;
  /** Rules on whether a solver's answer is the answer line's, where the answer checker cannot tell: a small model. */
  matcher: string;
  /** Screens the finished text, solves blind and rates. Never a model of the writer's family. */
  checker: string;
  /** Rates the ideas of the slots that have an aim, before one is chosen: the model on this computer, which costs nothing. */
  ideaRater?: string;
  /** The rest of the key's checks (verify.ts). */
  full?: FullChecks;
}

export interface FullChecks {
  /** Solves blind too: another company's model, so that it shares no blind spots with the first solver or the writer. */
  secondSolver: string;
  /** Works every calculation again, in code. */
  recompute: string;
  /**
   * Looks for a page that supports each fact. The one checker that may be of the writer's family, though never the
   * writer itself (the user's decision, 22 December 2026): its "supported" counts only with a page's own words from an
   * approved site, so it rests on the page and not on what the model remembers.
   */
  source: string;
  /** Rules on what the others doubt. */
  secondLook: string;
}

export type Stage = 'ideas' | 'idea-screen' | 'idea-rate' | 'write' | 'repair' | 'text-screen' | 'solve' | 'solve-2' | 'match' | 'compute' | 'source' | 'second-look' | 'rate';

/** A question of our own that a new one may not repeat. */
export interface OwnQuestion {
  /** Its bank id, or its place in a round being made. */
  id: string;
  question: QuestionText;
  topic?: string;
}

export interface FlowContext {
  library: readonly LibraryQuestion[];
  /** What drafts are screened against: the library, and whatever else has been kept. */
  index: SearchIndex;
  /** The questions in `index`, by id, to show a judge. */
  byId: ReadonlyMap<string, Pick<Question, 'stem' | 'answer'> & Partial<Pick<Question, 'choices' | 'answerLetter'>>>;
  /** Each library question's topic (library.ts, topicsById). */
  topicOf: ReadonlyMap<string, string>;
  checks: CheckContext;
  /** DOE questions of each tier for the rater, by category. Leave out to skip the rating. */
  anchors?: (slot: Slot) => Anchors;
  /** Sends one stage's requests and returns the replies by request id. `prompt` is the version of the stage's prompt. */
  send: (stage: Stage, model: string, prompt: string, requests: ModelRequest[], expectedOutputTokens: number) => Promise<Map<string, ModelReply>>;
  /** Varies the DOE examples the writer is shown from run to run. */
  salt: string;
  /** Library questions never shown to the writer: those held back as tests. */
  exclude?: ReadonlySet<string>;
  /** Our own questions that drafts are screened against besides the library: the bank's, and those of the rounds being made. */
  others?: readonly OwnQuestion[];
  /** The news items, by id. An Energy slot names the one it is written from, and has to have one. */
  news?: ReadonlyMap<string, NewsItem>;
  /** Where the searching checks may look: needed with `models.full`. */
  sources?: SourceLists;
  /** Whether a clean question gets the second look all the same, to measure how often the checks are wrong together. */
  spotCheck?: (slot: Slot) => boolean;
  /**
   * The whole round, where only some of its slots are asked for: the first pairs of a round are tried before the rest is
   * paid for. Their ideas are then asked for in the requests the whole round would make, and it finds the replies on file.
   */
  round?: readonly Slot[];
  /** Ideas chosen beforehand, by slot id: such a slot starts at the writing. */
  start?: ReadonlyMap<string, Idea>;
  /**
   * Questions already in words, by slot id: those a reviewer changed (revise.ts). Such a slot starts at the house-style
   * checks, and what they find is for the person to mend: nothing rewrites a person's words but a second look's fix.
   */
  given?: ReadonlyMap<string, Written>;
  /**
   * Questions a reviewer wants changed and did not reword, by slot id, with the note. The writer makes the change in
   * place of writing afresh. Such a slot has its idea in `start`, and says the form the question is to have.
   */
  change?: ReadonlyMap<string, { question: QuestionText; note: string }>;
  /** The key letters of the round's questions that stand, for the new ones to make an even spread with. Without it each key stays where the plan put it. */
  letters?: readonly Letter[];
  /** Answers tried for a slot before and lost: its writer is told that they are used up. */
  avoid?: ReadonlyMap<string, readonly string[]>;
  /** The difficulty rating a slot's idea should have. It needs `models.ideaRater` and `anchors`. */
  aim?: (slot: Slot) => number | undefined;
  /** Whether a slot with an aim would rather be asked again than take an idea on the wrong side of it (`offAim`). */
  insist?: (slot: Slot) => boolean;
  /** Ask for a long draft again, shorter, as the full flow does, where the trial of a writer wants it. */
  shorten?: boolean;
  /** Stop once each slot has its idea: a trial of the instructions for ideas pays for nothing after them. */
  ideasOnly?: boolean;
}

/** How many of the library questions near an idea the writer is shown as cues already used. */
export const NEAR_SHOWN = 12;
/** A sound draft whose stem is this many times DOE's median for its kind is asked for once more, shorter. It was 1.3 in the second pilot, where the shorter versions of 21 questions included the few that read as clipped. */
export const LONG_STEM = 1.5;
/** …and the shorter version may be this many times the median: asked for less, the writer clips. */
export const SHORTER_STEM = 1.3;
/** How many of our own questions nearest a draft the judge is shown, after the library's. */
export const OWN_SHOWN = 5;

export interface ScreenedIdea {
  idea: Idea;
  relation: Relation | null;
  match: string;
  reason: string;
  /** Why it was not used, when it was not. */
  dropped?: string;
  /** How hard it was rated, where the slot has an aim. */
  rating?: number | null;
}

export interface SlotRun {
  slot: Slot;
  ideas: ScreenedIdea[];
  chosen?: Idea;
  /** The next best idea, kept in case the first fails later. */
  spare?: Idea;
  /** The question after the automatic fixes, and after the repair when there was one. */
  written?: Written;
  repaired: boolean;
  /** What the house-style checks said of the final text. */
  findings: Finding[];
  judgment?: Judgment | null;
  solution?: Solution | null;
  /** The matcher's ruling, when the answer checker did not accept the solver's short answer. */
  match?: Match | null;
  /** What the second solver, another company's model, made of it. */
  second?: Solution | null;
  source?: SourceCheck | null;
  rating?: number | null;
  /** 'passed': through every check, or upheld by the second look. 'second-look': one was needed and none was made. 'ended': fell out. */
  outcome: 'passed' | 'second-look' | 'ended';
  ended?: { stage: Stage | 'style'; reason: string };
  /** The doubts a second look is asked to settle. */
  doubts: string[];
  /** Sound but long, and replaced by a shorter version that is sound too. */
  shortened?: true;
  /** What the reviewer should know and no check decides. */
  remarks: string[];
  /** Clean, and given a second look all the same. */
  spotCheck?: true;
  ruling?: SecondLook | null;
  /** Every check made on the words the question has now. */
  checks: Partial<Record<CheckName, CheckResult>>;
  /** The question before it was mended, with what was found then. */
  before?: { question: QuestionText; doubts: string[]; ruling: SecondLook; checks: Partial<Record<CheckName, CheckResult>> };
}

export interface StageCost {
  model: string;
  calls: number;
  usage: Usage;
  cost: number;
  /** Requests the model declined, by category, whether or not its fallback then answered. */
  refusals: Record<string, number>;
}

export interface FlowResult {
  runs: SlotRun[];
  costs: Partial<Record<Stage, StageCost>>;
}

const RANK: Record<Relation, number> = { new: 0, related: 1, template: 2, reversed: 3, same: 3 };

const list = (ctx: FlowContext, q: Query): Listed[] => neighbours(ctx.index, q, TOP).map((n) => ({ id: n.id, line: onOneLine(n.id, ctx.byId.get(n.id)!) }));

/** Our own questions as search takes them, and the nearest of them to a draft, as a judge is shown them. */
function ownSearch(own: readonly OwnQuestion[]) {
  const index = buildIndex(own.map((o) => ({ id: o.id, ...draftQuery(o.question) })));
  const byId = new Map(own.map((o) => [o.id, o.question]));
  return {
    index,
    near: (q: Query, allowed: (id: string) => boolean = () => true): Listed[] =>
      own.length === 0
        ? []
        : neighbours(index, q, 2 * OWN_SHOWN)
            .filter((n) => allowed(n.id))
            .slice(0, OWN_SHOWN)
            .map((n) => ({ id: n.id, line: onOneLine(n.id, byId.get(n.id)!) })),
  };
}

/** A written question as search takes it. */
export function draftQuery(q: QuestionText): Query {
  return { stem: q.stem, answer: q.answer, ...(q.choices ? { choices: q.choices } : {}) };
}

/** The slots of one ideas request: those of a round that share a kind, a reach, a category and a topic, and each Energy slot alone. */
export function ideaGroups(slots: readonly Slot[], reach: (slot: Slot) => Reach = (slot) => reachOf(slot)): Slot[][] {
  const groups = new Map<string, Slot[]>();
  for (const slot of slots) {
    const key = slot.subject === 'energy' ? `energy/${slot.id}` : `${slot.level}/${slot.tier}/${slot.kind}/${reach(slot)}/${slot.subject}/${slot.topic}`;
    groups.set(key, [...(groups.get(key) ?? []), slot]);
  }
  // Two at a time: a topic with more slots than that (several rounds made at once) is asked in turns.
  return [...groups.values()].flatMap((g) => Array.from({ length: Math.ceil(g.length / 2) }, (_, i) => g.slice(2 * i, 2 * i + 2)));
}

/**
 * The idea a slot goes on with, and its spare: the furthest from the library first ("new", then "related",
 * then "template"), in the writer's own order. An idea whose answer another slot has already taken is passed over.
 *
 * With an `aim` the rating nearest to it comes before all that. An idea that could not be rated counts as 3, the middle.
 */
export function chooseIdeas(ideas: ScreenedIdea[], taken: Set<string>, aim?: number): { chosen?: Idea; spare?: Idea } {
  const off = (s: ScreenedIdea) => (aim === undefined ? 0 : Math.abs((s.rating ?? 3) - aim));
  const open = ideas
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => !s.dropped)
    .sort((a, b) => off(a.s) - off(b.s) || RANK[a.s.relation!] - RANK[b.s.relation!] || a.i - b.i);
  const picked: Idea[] = [];
  for (const { s } of open) {
    const answer = plain(s.idea.answer);
    if (taken.has(answer)) {
      s.dropped = 'Another slot of this run has an idea with the same answer.';
      continue;
    }
    if (picked.length < 2) picked.push(s.idea);
    if (picked.length === 1) taken.add(answer);
  }
  return { ...(picked[0] ? { chosen: picked[0] } : {}), ...(picked[1] ? { spare: picked[1] } : {}) };
}

/**
 * Whether an idea is on the wrong side of a slot's aim: too easy for a slot meant to be harder than most, or too hard
 * for any other. The middle rating suits both, and stands for an idea that could not be rated.
 */
export const offAim = (rating: number | null | undefined, aim: number): boolean => (aim >= 3 ? (rating ?? 3) < 3 : (rating ?? 3) > 3);

/** Refuse a set-up in which a model would check work of its own family, or two solvers would share theirs. */
function checkModels(models: FlowModels): void {
  const writer = modelFamily(models.writer);
  if (modelFamily(models.checker) === writer) throw new Error('The checker must not be the writer’s model, or another of its family: a model shares its own blind spots.');
  if (!models.full) return;
  const { secondSolver, recompute, source, secondLook } = models.full;
  for (const [what, model] of [['second solver', secondSolver], ['recomputation', recompute], ['second look', secondLook]] as const) {
    if (modelFamily(model) === writer) throw new Error(`The ${what} must not be done by the writer’s model, or another of its family.`);
  }
  if (source === models.writer) throw new Error('The source check must not be done by the writer itself.');
  if (modelFamily(secondSolver) === modelFamily(models.checker)) throw new Error('The second solver must be of another family than the first: two of one family can share a wrong belief.');
}

/** A word answer in the form two answers are compared in, or '' for a number or a list's item numbers, which may well come twice. */
export const answerKey = (answer: string): string => (isNumber(answer) || /^(all|none|\d)\b/i.test(answer.trim()) ? '' : plain(answer));

export async function makeDrafts(slots: readonly Slot[], models: FlowModels, ctx: FlowContext): Promise<FlowResult> {
  checkModels(models);
  if (models.full && !ctx.sources) throw new Error('The searching checks need the source lists.');
  if (new Set(slots.map((s) => s.id)).size !== slots.length) throw new Error('Two slots have the same id.');
  const newsOf = (slot: Slot): NewsItem | undefined => (slot.newsId ? ctx.news?.get(slot.newsId) : undefined);
  for (const slot of slots) if (slot.subject === 'energy' && !newsOf(slot)) throw new Error(`The Energy slot ${slot.id} has no news item to be written from (news.ts, assignNews).`);

  const runs: SlotRun[] = slots.map((slot) => ({ slot, ideas: [], repaired: false, findings: [], outcome: 'ended', doubts: [], remarks: [], checks: {} }));
  const bySlot = new Map(runs.map((r) => [r.slot.id, r]));
  const costs: FlowResult['costs'] = {};
  const send = async (stage: Stage, model: string, prompt: string, requests: ModelRequest[], expected: number) => {
    if (requests.length === 0) return new Map<string, ModelReply>();
    const replies = await ctx.send(stage, model, prompt, requests, expected);
    const mine = requests.map((r) => replies.get(r.id)).filter((r): r is ModelReply => !!r);
    const before = costs[stage] ?? { model, calls: 0, usage: NO_USAGE, cost: 0, refusals: {} };
    const refusals = { ...before.refusals };
    for (const [category, n] of Object.entries(refusalsIn(mine))) refusals[category] = (refusals[category] ?? 0) + n;
    costs[stage] = { model, calls: before.calls + mine.length, usage: mine.reduce((u, r) => addUsage(u, r.usage), before.usage), cost: mine.reduce((c, r) => c + r.cost, before.cost), refusals };
    return replies;
  };
  const end = (run: SlotRun, stage: NonNullable<SlotRun['ended']>['stage'], reason: string) => {
    run.outcome = 'ended';
    run.ended = { stage, reason };
  };
  const failed = (reply: ModelReply | undefined) => (reply ? `${reply.outcome}${reply.note ? `: ${reply.note}` : ''}` : 'no reply');
  const others = ctx.others ?? [];
  const own = ownSearch(others);

  /* Step 2: ideas, for the slots that have none yet. */
  const examples = (slot: Slot, count: number) => levelExamples(ctx.library, slot, count, ctx.salt, ctx.exclude);
  // An aim needs a model to rate the ideas by it, and what a rating means.
  const aimOf = (slot: Slot) => (models.ideaRater && ctx.anchors ? ctx.aim?.(slot) : undefined);
  const reach = (slot: Slot) => reachOf(slot, aimOf(slot));
  const toAsk = slots.filter((s) => !ctx.start?.has(s.id) && !ctx.given?.has(s.id));
  const groups = ctx.round ? ideaGroups(ctx.round, reach).filter((group) => group.some((s) => toAsk.some((x) => x.id === s.id))) : ideaGroups(toAsk, reach);
  const takenIn = (group: readonly Slot[]) => {
    const { level, topic } = group[0]!;
    const tried = group.flatMap((s) => ctx.avoid?.get(s.id) ?? []);
    const ours = others.filter((o) => o.topic === topic && answerKey(o.question.answer)).map((o) => o.question.answer);
    return [...new Set([...tried, ...ours].map((a) => a.toLowerCase()))].concat(takenAnswers(ctx.library, ctx.topicOf, level, topic));
  };
  const ideaRequests = groups.map((group) => {
    const shown = examples(group[0]!, 4);
    const news = newsOf(group[0]!);
    return ideasRequest(`ideas-${group.map((s) => s.id).join('-')}`, group, { examples: shown, taken: takenIn(group), reach: reach(group[0]!), ...(news ? { news } : {}) }, models.writer);
  });
  // The plain and the deep instructions are two prompts, so their requests go apart and are kept apart.
  const ofReach = (r: Reach) => send('ideas', models.writer, IDEAS_PROMPT[r], ideaRequests.filter((_, g) => reach(groups[g]![0]!) === r), 2500);
  const ideaReplies = new Map((await Promise.all([ofReach('plain'), ofReach('deep')])).flatMap((replies) => [...replies]));
  groups.forEach((group, g) => {
    const reply = ideaReplies.get(ideaRequests[g]!.id);
    const ideas = reply ? readIdeas(reply, group) : null;
    for (const slot of group) {
      const run = bySlot.get(slot.id);
      if (!run) continue;
      const mine = ideas?.get(slot.id) ?? [];
      run.ideas = mine.map((idea) => ({ idea, relation: null, match: '', reason: '' }));
      if (mine.length === 0) end(run, 'ideas', ideas ? 'The writer gave no idea for this slot.' : failed(reply));
    }
  });

  /* Step 3: screen the ideas against the library and our own questions, and against each other. */
  const beside = (q: Query) => [...list(ctx, q), ...own.near(q)];
  const screens = runs.flatMap((run) => run.ideas.map((screened, n) => ({ run, screened, listed: beside(ideaQuery(screened.idea)), id: `ij-${run.slot.id}-${n + 1}` })));
  const screenReplies = await send('idea-screen', models.ideaJudge, JUDGE_PROMPT, screens.map((s) => judgeRequest(s.id, s.screened.idea, s.listed, models.ideaJudge)), 400);
  for (const s of screens) {
    const reply = screenReplies.get(s.id);
    const judgment = reply ? readJudgment(reply, s.listed) : null;
    if (!judgment) {
      s.screened.dropped = `No judgment (${failed(reply)}).`;
      continue;
    }
    Object.assign(s.screened, { relation: judgment.relation, match: judgment.match, reason: judgment.reason });
    if (isRepeat(judgment.relation)) s.screened.dropped = `The library already asks it (${judgment.relation}${judgment.match ? ` with ${judgment.match}` : ''}).`;
  }
  // How hard is what is left? Only for the slots with an aim.
  const toRate = screens.filter((s) => aimOf(s.run.slot) !== undefined && !s.screened.dropped).map((s) => ({ ...s, id: s.id.replace(/^ij-/, 'ir-') }));
  if (toRate.length) {
    const ideaRatings = await send('idea-rate', models.ideaRater!, RATE_PROMPT, toRate.map((s) => rateIdeaRequest(s.id, s.run.slot, s.screened.idea, ctx.anchors!(s.run.slot), models.ideaRater!)), 200);
    for (const s of toRate) {
      s.screened.rating = ideaRatings.get(s.id) ? (readRating(ideaRatings.get(s.id)!)?.score ?? null) : null;
      if (ctx.insist?.(s.run.slot) && offAim(s.screened.rating, aimOf(s.run.slot)!)) s.screened.dropped = `Rated ${s.screened.rating}, and this slot wants ${aimOf(s.run.slot)}.`;
    }
  }
  // An answer one of our own questions has is taken from the start, so two rounds do not share it.
  const answersTaken = new Set(others.map((o) => answerKey(o.question.answer)).filter(Boolean));
  const nearIdea = new Map<string, Listed[]>();
  for (const run of runs) {
    if (ctx.given?.has(run.slot.id)) continue;
    const given = ctx.start?.get(run.slot.id);
    if (given) {
      run.chosen = given;
      nearIdea.set(run.slot.id, beside(ideaQuery(given)).slice(0, NEAR_SHOWN));
      continue;
    }
    if (run.ended) continue;
    const { chosen, spare } = chooseIdeas(run.ideas, answersTaken, aimOf(run.slot));
    if (!chosen) {
      const missed = run.ideas.some((i) => i.dropped?.startsWith('Rated '));
      end(run, missed ? 'idea-rate' : 'idea-screen', missed ? 'No idea that is left is as hard, or as easy, as this slot wants.' : 'Every idea repeats the library, or another slot’s idea.');
      continue;
    }
    run.chosen = chosen;
    if (spare) run.spare = spare;
    nearIdea.set(run.slot.id, screens.find((s) => s.run === run && s.screened.idea === chosen)!.listed.slice(0, NEAR_SHOWN));
  }

  if (ctx.ideasOnly) return { runs, costs };

  /* Step 4: write. Step 5: the house-style checks, with one repair. */
  const writing = runs.filter((r) => r.chosen);
  const contextOf = (run: SlotRun): WriteContext => {
    const news = newsOf(run.slot);
    return { examples: examples(run.slot, 3), near: nearIdea.get(run.slot.id) ?? [], lengths: stemLengths(ctx.checks.profile, run.slot), reach: reach(run.slot), ...(news ? { news } : {}) };
  };
  const checkStyle = (run: SlotRun) => {
    run.findings = checkQuestion(run.written!.draft, ctx.checks);
    noteCheck(run, 'style', !hasErrors(run.findings), 'code', undefined, undefined, run.findings);
  };
  const take = (run: SlotRun, reply: ModelReply | undefined): void => {
    const written = reply ? readWritten(reply, run.slot, newsOf(run.slot)) : null;
    if (!written) {
      if (!run.written) end(run, 'write', failed(reply));
      return;
    }
    run.written = withFixes(written);
    checkStyle(run);
  };
  const requestFor = (run: SlotRun) => {
    const change = ctx.change?.get(run.slot.id);
    const id = `write-${run.slot.id}`;
    return change ? changeRequest(id, run.slot, run.chosen!, contextOf(run), change.question, change.note, models.writer) : writeRequest(id, run.slot, run.chosen!, contextOf(run), models.writer);
  };
  const writeReplies = await send('write', models.writer, WRITE_PROMPT, writing.map(requestFor), 2500);
  for (const run of writing) take(run, writeReplies.get(`write-${run.slot.id}`));
  const toRepair = writing.filter((run) => run.written && hasErrors(run.findings));
  const repairReplies = await send('repair', models.writer, WRITE_PROMPT, toRepair.map((run) => repairRequest(`repair-${run.slot.id}`, run.slot, run.chosen!, contextOf(run), run.written!, run.findings, models.writer)), 2500);
  for (const run of toRepair) {
    run.repaired = true;
    // A repair that cannot be read leaves the first draft, and its errors, standing.
    take(run, repairReplies.get(`repair-${run.slot.id}`));
  }
  /* A sound draft that runs long is asked for again, shorter. A list question is as long as its list, and is left. */
  const words = (run: SlotRun) => wordCount(run.written!.draft.question.stem);
  const usual = (run: SlotRun) => stemLengths(ctx.checks.profile, run.slot).usual;
  const long = models.full || ctx.shorten ? writing.filter((run) => run.written && !run.ended && !ctx.change?.has(run.slot.id) && !hasErrors(run.findings) && /^(short_answer|multiple_choice)$/.test(run.slot.form) && words(run) > LONG_STEM * usual(run)) : [];
  const ask = (run: SlotRun): Finding => ({ level: 'error', code: 'stem-over-usual', message: `The stem has ${words(run)} words, and half of the official questions of this kind have ${usual(run)} or fewer. Ask the same thing in about ${Math.round(SHORTER_STEM * usual(run))} words, keeping what a player needs and the one answer it has. Save words by saying less, not by clipping: a moderator reads it aloud, so keep whole sentences with their articles and verbs.` });
  const shorter = await send('repair', models.writer, WRITE_PROMPT, long.map((run) => repairRequest(`shorten-${run.slot.id}`, run.slot, run.chosen!, contextOf(run), run.written!, [ask(run)], models.writer)), 2500);
  for (const run of long) {
    const reply = shorter.get(`shorten-${run.slot.id}`);
    const before = { written: run.written!, findings: run.findings, style: run.checks.style };
    const length = words(run);
    const written = reply ? readWritten(reply, run.slot, newsOf(run.slot)) : null;
    if (!written) continue;
    run.written = withFixes(written);
    checkStyle(run);
    if (!hasErrors(run.findings) && !written.timeTied && words(run) < length) run.shortened = true;
    else {
      run.written = before.written;
      run.findings = before.findings;
      run.checks.style = before.style;
    }
  }
  for (const run of runs) {
    const given = ctx.given?.get(run.slot.id);
    if (!given) continue;
    run.written = withFixes(given);
    checkStyle(run);
  }
  const broken = (run: SlotRun) => run.findings.filter((f) => f.level === 'error').map((f) => f.code).join(', ');
  for (const run of runs) {
    if (!run.written || run.ended) continue;
    if (run.written.timeTied) end(run, 'write', 'The writer says the answer may change with time.');
    else if (hasErrors(run.findings)) end(run, 'style', broken(run));
  }
  // Now and not later: the paid checks are made on the choices as they will be read out. A person's words stay as they are.
  const fresh = ctx.letters ? runs.filter((run) => run.written && !run.ended && !ctx.given?.has(run.slot.id) && !ctx.change?.has(run.slot.id)) : [];
  spreadKeys(fresh.map((run) => run.written!), ctx.letters).forEach((written, i) => {
    if (written === fresh[i]!.written) return;
    fresh[i]!.written = written;
    checkStyle(fresh[i]!);
  });

  /* Step 6: screen the finished text against the library, our own questions and the drafts before it. */
  const screenText = async (drafts: SlotRun[], again = '') => {
    // Of two drafts on one fact only the later is dropped, so each is held against those that stand before it.
    const place = new Map(runs.map((r, i) => [r.slot.id, i]));
    const standing = runs.filter((r) => r.written && !r.ended);
    const ours = ownSearch([...others, ...standing.map((r) => ({ id: r.slot.id, question: r.written!.draft.question }))]);
    const fallen = new Set<string>();
    const screening = drafts.map((run) => {
      const query = draftQuery(run.written!.draft.question);
      const earlier = (id: string) => id !== run.slot.id && (!place.has(id) || place.get(id)! < place.get(run.slot.id)! || !drafts.some((d) => d.slot.id === id));
      const copy = nearCopies(ctx.index, query)[0] ?? nearCopies(ours.index, query).find((c) => earlier(c.id));
      return { run, copy, listed: copy ? [] : [...list(ctx, query), ...ours.near(query, earlier)] };
    });
    const asked = screening.filter((s) => !s.copy);
    const replies = await send('text-screen', models.checker, JUDGE_PROMPT, asked.map((s) => judgeRequest(`tj-${s.run.slot.id}${again}`, s.run.written!.draft.question, s.listed, models.checker)), 500);
    for (const s of screening) {
      if (s.copy) {
        end(s.run, 'text-screen', `Nearly a copy of ${s.copy.id}.`);
        noteCheck(s.run, 'original', false, 'code', undefined, undefined, { copyOf: s.copy });
        fallen.add(s.run.slot.id);
        continue;
      }
      const reply = replies.get(`tj-${s.run.slot.id}${again}`);
      const said = reply ? readJudgment(reply, s.listed) : null;
      // A draft that has itself just been dropped is no reason to drop this one.
      s.run.judgment = said && said.closest.some((c) => fallen.has(c.id)) ? judgmentFrom(said.closest.filter((c) => !fallen.has(c.id)), said.tests) : said;
      const judgment = s.run.judgment;
      if (!judgment) end(s.run, 'text-screen', `No judgment (${failed(reply)}).`);
      else if (isRepeat(judgment.relation)) end(s.run, 'text-screen', `${place.has(judgment.match) || others.some((o) => o.id === judgment.match) ? 'Another of our own questions' : 'The library'} already asks it (${judgment.relation}${judgment.match ? ` with ${judgment.match}` : ''}): ${judgment.reason}`);
      noteCheck(s.run, 'original', !s.run.ended, models.checker, reply, JUDGE_PROMPT, judgment ?? { unread: failed(reply) });
      if (s.run.ended) fallen.add(s.run.slot.id);
    }
  };
  await screenText(runs.filter((r) => r.written && !r.ended));

  /* Step 7: is the key right, and the only answer? */
  const screened = runs.filter((r) => r.judgment && !r.ended);
  await checkKeys(screened, models, ctx, send);
  if (!models.full) for (const run of screened) run.outcome = run.doubts.length ? 'second-look' : 'passed';
  else {
    const open = screened.filter((r) => !r.ended);
    for (const run of open) if (!run.doubts.length && ctx.spotCheck?.(run.slot)) run.spotCheck = true;
    const clean = (run: SlotRun) => !run.doubts.length && !run.spotCheck;
    await lookAgain(open.filter((r) => !clean(r)), models, ctx, send);
    const toMend: SlotRun[] = [];
    for (const run of open) {
      const ruling = run.ruling;
      if (clean(run) || ruling?.ruling === 'key right') run.outcome = 'passed';
      else if (!ruling) end(run, 'second-look', 'The second look gave no ruling.');
      else if (ruling.ruling === 'key wrong') end(run, 'second-look', `The key is wrong: ${ruling.reason}`);
      else {
        const question = mended(run.written!.draft.question, ruling.fix);
        if (!question) {
          end(run, 'second-look', `Ambiguous, and no small change would mend it: ${ruling.reason}`);
          continue;
        }
        run.before = { question: run.written!.draft.question, doubts: run.doubts, ruling, checks: run.checks };
        run.checks = {};
        run.doubts = [];
        delete run.ruling;
        run.written = { ...run.written!, draft: tidy({ ...run.written!.draft, question }).draft };
        checkStyle(run);
        if (hasErrors(run.findings)) end(run, 'style', `Mended, and then: ${broken(run)}`);
        else toMend.push(run);
      }
    }
    /* Mended once: steps 5 to 7 again, on the new words. A second failure drops it. */
    if (toMend.length) {
      await screenText(toMend, '-m');
      const left = toMend.filter((r) => !r.ended);
      await checkKeys(left, models, ctx, send, '-m');
      const still = left.filter((r) => !r.ended);
      await lookAgain(still.filter((r) => r.doubts.length), models, ctx, send, '-m');
      for (const run of still) {
        if (!run.doubts.length || run.ruling?.ruling === 'key right') run.outcome = 'passed';
        else end(run, 'second-look', `Mended once, and ${run.ruling ? `then ruled ${run.ruling.ruling}: ${run.ruling.reason}` : 'the second look gave no ruling on it.'}`);
      }
    }
  }

  /* Step 8: rate the difficulty of what came through. */
  if (ctx.anchors) {
    const through = runs.filter((r) => r.outcome !== 'ended');
    const rateReplies = await send('rate', models.checker, RATE_PROMPT, through.map((run) => rateRequest(`rate-${run.slot.id}`, run.written!.draft.question, run.slot.level, ctx.anchors!(run.slot), models.checker)), 300);
    for (const run of through) {
      const reply = rateReplies.get(`rate-${run.slot.id}`);
      const rating = reply ? readRating(reply) : null;
      run.rating = rating?.score ?? null;
      // One rating decides nothing: it counts in the average of a round (assemble.ts).
      noteCheck(run, 'difficulty', true, models.checker, reply, RATE_PROMPT, rating ?? { unread: failed(reply) });
    }
  }
  return { runs, costs };
}
