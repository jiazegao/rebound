/**
 * Plan step 7, joined: whether a written question's key is right and is the only answer.
 *
 *   two blind solvers ─┐
 *   worked out in code ├→ doubts → second look → key right: it passes
 *   or a page found   ─┘                       → key wrong: it is dropped
 *                                              → ambiguous: mended once, and steps 5 to 7 again
 *
 * None of these checks sees the writer's reasons. The solvers see the question as a player hears it and nothing else;
 * the first is a Claude model of another family than the writer's, and the second another company's. What a check
 * finds is written down as a doubt, in a plain sentence, and any doubt goes to the second look. So does one clean
 * question in ten, picked with a seed, to measure how often all the checks are wrong together.
 *
 * Time is settled here and not by the second look, which rules on right and wrong: a question that two of its checks
 * think needs more than twice the time allowed is dropped, and one such opinion is a remark for the reviewer.
 */
import type { Letter } from '../../src/core/schema';
import type { FlowContext, FlowModels, SlotRun, Stage } from './flow';
import { questionHash } from './hash';
import type { ModelReply, ModelRequest } from './llm';
import { COMPUTE_PROMPT, computationAgrees, computeRequest, readComputation, type Computation } from './steps/compute';
import { MATCH_PROMPT, matchRequest, readMatch, settled, type Match } from './steps/match';
import { readSecondLook, SECOND_PROMPT, secondLookRequest, type SecondLook } from './steps/second';
import { compare, readSolution, SOLVE_PROMPT, solveRequest, unacceptedAnswers, type Solution } from './steps/solve';
import { readSourceCheck, SOURCE_PROMPT, sourceRequest, type SourceCheck } from './steps/source';
import { isWorkedOut } from './text';
import type { CheckName, CheckResult, NewsItem, QuestionText, Slot } from './types';

/** Sends one stage's requests and adds what they cost to the flow's account. */
export type Send = (stage: Stage, model: string, prompt: string, requests: ModelRequest[], expectedOutputTokens: number) => Promise<Map<string, ModelReply>>;

/** Seconds a player has after the reading ends. */
export const ALLOWED = { tossup: 5, bonus: 20 } as const;

/** How many of a solver's other answers are put to the matcher: a solver that lists more is listing forms. */
export const OTHER_ANSWERS_ASKED = 3;

/**
 * The other answers of a solver that the matcher is asked about. A solver names "another answer that could be
 * defended" for one DOE question in five, and a third of those are the answer line's own answer in other
 * words. For a short answer, each one the answer checker refuses goes to the matcher, and only those it does
 * not accept are counted. For multiple choice another answer is another choice, and is counted as it stands.
 */
export function otherAnswersToAsk(question: QuestionText, solution: Solution): string[] {
  return question.format === 'short_answer' ? unacceptedAnswers(question, solution).slice(0, OTHER_ANSWERS_ASKED) : [];
}

/** Whether a solver finds a question too long for the time: by its estimate, or by calling that a fault. */
export function tooSlow(slot: Pick<Slot, 'kind'>, said: Pick<Solution, 'seconds'> & Partial<Pick<Solution, 'problems'>>): boolean {
  return said.seconds > 2 * ALLOWED[slot.kind] || !!said.problems?.some((p) => p.kind === 'too-slow');
}

/**
 * The doubts a blind solver's reply raises about a question, each in a sentence the second look can be shown:
 * an answer that is not the key's, another answer it thinks defensible, a fault it reports, or far too long
 * a working for the time allowed. `others` are the other answers to count: by default every one the answer
 * checker would mark wrong, and in the flow only those the matcher too finds different (`otherAnswersToAsk`).
 *
 * `who` names the solver. `time: false` leaves the time out, where the caller settles it (`tooSlow`).
 */
export function solverDoubts(slot: Pick<Slot, 'kind'>, question: QuestionText, solution: Solution, match: Match | null, others: readonly string[] = unacceptedAnswers(question, solution), more: { who?: string; time?: boolean } = {}): string[] {
  const who = more.who ?? 'A solver';
  const time = more.time ?? true;
  const doubts: string[] = [];
  const said = question.format === 'multiple_choice' ? `${solution.letter}) ${solution.answer}` : solution.answer;
  const verdict = settled(compare(question, solution), match);
  if (verdict === 'disagrees') doubts.push(`${who} who saw only the question answered ${said}, with confidence ${solution.confidence} of 5.`);
  if (verdict === 'close') doubts.push(`${who} answered ${said}, which could not be matched to the answer line for certain.`);
  for (const other of others) doubts.push(`${who} thought "${other}" could also be defended.`);
  for (const p of solution.problems) if (time || p.kind !== 'too-slow') doubts.push(`${who} reported a fault (${p.kind}): ${p.note}`);
  const allowed = ALLOWED[slot.kind];
  if (time && solution.seconds > 2 * allowed) doubts.push(`${who} thought it needs about ${Math.round(solution.seconds)} seconds; ${allowed} are allowed.`);
  return doubts;
}

/** One solver's work on a question. */
export interface Solve {
  solution: Solution | null;
  /** The matcher's ruling, when the answer checker did not accept the solver's short answer. */
  match: Match | null;
  /** The other answers that count: the solver named them, and the matcher too found them different. */
  others: string[];
  reply?: ModelReply;
}

const why = (reply: ModelReply | undefined) => (reply ? `${reply.outcome}${reply.note ? `: ${reply.note}` : ''}` : 'no reply');
const questionOf = (run: SlotRun): QuestionText => run.written!.draft.question;

/** Record a check on the words the question has now. */
export function noteCheck(run: SlotRun, name: CheckName, passed: boolean, by: string, reply: ModelReply | undefined, prompt: string | undefined, details: unknown): void {
  const usage = reply?.usage;
  const check: CheckResult = {
    passed,
    at: reply?.at ?? new Date().toISOString(),
    by: reply?.model ?? by,
    textHash: questionHash(questionOf(run)),
    ...(prompt ? { prompt } : {}),
    ...(usage ? { tokens: { input: usage.input + usage.cacheRead + usage.cacheWrite, output: usage.output } } : {}),
    details,
  };
  run.checks[name] = check;
}

/** Put some questions to one blind solver, and what the answer checker does not accept to the matcher. `tag` keeps the ids of one solver and one pass apart. */
async function solveWith(runs: readonly SlotRun[], solver: string, stage: 'solve' | 'solve-2', tag: string, again: string, models: FlowModels, send: Send): Promise<Map<SlotRun, Solve>> {
  const id = (kind: string, run: SlotRun, n?: number) => `${kind}${tag}-${run.slot.id}${n ? `-${n}` : ''}${again}`;
  const replies = await send(stage, solver, SOLVE_PROMPT, runs.map((run) => solveRequest(id('solve', run), questionOf(run), run.slot.level, solver)), 900);
  const out = new Map<SlotRun, Solve>();
  for (const run of runs) {
    const reply = replies.get(id('solve', run));
    out.set(run, { solution: reply ? readSolution(reply) : null, match: null, others: [], ...(reply ? { reply } : {}) });
  }
  const solved = runs.filter((run) => out.get(run)!.solution);
  // Where the answer checker does not accept a short answer, a small model says whether a judge would.
  const disputed = solved.filter((run) => questionOf(run).format === 'short_answer' && compare(questionOf(run), out.get(run)!.solution!) !== 'agrees');
  // The same model says whether another answer the solver names is only the answer line's in other words.
  const asked = solved.flatMap((run) => otherAnswersToAsk(questionOf(run), out.get(run)!.solution!).map((answer, i) => ({ run, answer, id: id('other', run, i + 1) })));
  const matches = await send(
    'match',
    models.matcher,
    MATCH_PROMPT,
    [...disputed.map((run) => matchRequest(id('match', run), questionOf(run), out.get(run)!.solution!.answer, run.slot.level, models.matcher)), ...asked.map((a) => matchRequest(a.id, questionOf(a.run), a.answer, a.run.slot.level, models.matcher))],
    150,
  );
  const ruling = (key: string) => (matches.get(key) ? readMatch(matches.get(key)!) : null);
  for (const run of disputed) out.get(run)!.match = ruling(id('match', run));
  for (const run of solved) {
    const mine = out.get(run)!;
    // Another answer stays a doubt unless the matcher accepts it as the answer line's own.
    mine.others = questionOf(run).format === 'short_answer' ? asked.filter((a) => a.run === run && ruling(a.id)?.verdict !== 'accept').map((a) => a.answer) : unacceptedAnswers(questionOf(run), mine.solution!);
  }
  return out;
}

/** What a solver found, as the ledger and the reviewer are shown it. */
const solveDetails = (question: QuestionText, s: Solve) =>
  s.solution
    ? { answer: s.solution.answer, letter: s.solution.letter as Letter | '', verdict: settled(compare(question, s.solution), s.match), confidence: s.solution.confidence, others: s.others, problems: s.solution.problems, remarks: s.solution.remarks, seconds: s.solution.seconds, difficulty: s.solution.difficulty, ...(s.match ? { match: s.match } : {}) }
    : { unanswered: why(s.reply) };

const short = (text: string, most = 500) => (text.length <= most ? text : `${text.slice(0, most).replace(/\s+\S*$/, '')}…`);

/** The doubts a recomputation raises: another value, values that cannot all be true, a fault it reports, or no calculation at all. */
export function computeDoubts(question: QuestionText, c: Computation | null): string[] {
  if (!c || !c.ranCode) return ['No calculation in code could be made for it.'];
  const out: string[] = [];
  if (computationAgrees(question, c) === 'disagrees') out.push(`Working it out in code gave ${c.letter ? `${c.letter}) ` : ''}${c.answer}.`);
  if (!c.consistent) out.push('The calculation in code found that the values given cannot all be true together.');
  for (const p of c.problems) out.push(`The calculation in code raised a fault: ${p}`);
  return out;
}

/**
 * The doubts a source check raises. For a question that is worked out, no page need state the answer, so "not found"
 * is no doubt there: such a question is put to the search only when it is an Energy question, for its opening.
 */
export function sourceDoubts(s: SourceCheck | null, workedOut: boolean): string[] {
  if (!s) return workedOut ? [] : ['The search for a source gave no result that could be read.'];
  const out: string[] = [];
  if (s.verdict === 'contradicted') out.push(`A search found a page that goes against the answer line. ${short(s.note)}`);
  if (s.verdict === 'not-found' && !workedOut) out.push(`No page on the approved sites was found that supports the claim "${s.claim}".`);
  if (s.opening === 'false') out.push(`The opening sentence may not be true to the laboratory's news item. ${short(s.note)}`);
  return out;
}

/**
 * Check the keys of some written questions, and leave on each its doubts and a record of every check. `again` marks
 * the requests of a second pass, for a question that has been mended. Without `models.full` there is one blind solver
 * and nothing else, as in stage B's trials.
 */
export async function checkKeys(runs: readonly SlotRun[], models: FlowModels, ctx: FlowContext, send: Send, again = ''): Promise<void> {
  const { full } = models;
  const news = (run: SlotRun): NewsItem | undefined => (run.slot.newsId ? ctx.news?.get(run.slot.newsId) : undefined);
  const workedOut = (run: SlotRun) => isWorkedOut(questionOf(run), run.slot.skill);
  const toCompute = full ? runs.filter(workedOut) : [];
  // Every fact is looked up, and every Energy question, since its opening states a fact of its own.
  const toSource = full ? runs.filter((run) => !workedOut(run) || news(run)) : [];

  // None of these needs another's result, so they go at once.
  const [first, second, computed, sourced] = await Promise.all([
    solveWith(runs, models.checker, 'solve', '', again, models, send),
    full ? solveWith(runs, full.secondSolver, 'solve-2', '2', again, models, send) : null,
    full ? send('compute', full.recompute, COMPUTE_PROMPT, toCompute.map((run) => computeRequest(`compute-${run.slot.id}${again}`, questionOf(run), run.slot.level, full.recompute)), 900) : null,
    full ? send('source', full.source, SOURCE_PROMPT, toSource.map((run) => sourceRequest(`source-${run.slot.id}${again}`, questionOf(run), run.slot.level, ctx.sources!, ctx.checks.labs, full.source, news(run))), 1200) : null,
  ]);

  for (const run of runs) {
    const question = questionOf(run);
    const slow: number[] = [];
    run.doubts = [];
    const solver = (s: Solve, name: 'solve' | 'solve-2', who: string, by: string) => {
      const doubts = s.solution ? solverDoubts(run.slot, question, s.solution, s.match, s.others, { who, time: !full }) : [`${who} gave no answer (${why(s.reply)}).`];
      if (s.solution && tooSlow(run.slot, s.solution)) slow.push(s.solution.seconds);
      noteCheck(run, name, doubts.length === 0, by, s.reply, SOLVE_PROMPT, solveDetails(question, s));
      run.doubts.push(...doubts);
    };
    const one = first.get(run)!;
    run.solution = one.solution;
    if (one.match) run.match = one.match;
    else delete run.match;
    solver(one, 'solve', 'A solver', models.checker);
    if (!full) continue;

    const two = second!.get(run)!;
    run.second = two.solution;
    solver(two, 'solve-2', 'A second solver', full.secondSolver);
    if (toCompute.includes(run)) {
      const reply = computed!.get(`compute-${run.slot.id}${again}`);
      const c = reply ? readComputation(reply) : null;
      const doubts = computeDoubts(question, c);
      if (c && tooSlow(run.slot, c as Pick<Solution, 'seconds'>)) slow.push(c.seconds);
      noteCheck(run, 'compute', doubts.length === 0, full.recompute, reply, COMPUTE_PROMPT, c ?? { unread: why(reply) });
      run.doubts.push(...doubts);
    }
    if (toSource.includes(run)) {
      const reply = sourced!.get(`source-${run.slot.id}${again}`);
      const s = reply ? readSourceCheck(reply, ctx.sources!, ctx.checks.labs) : null;
      const doubts = sourceDoubts(s, workedOut(run));
      run.source = s;
      noteCheck(run, 'source', doubts.length === 0, full.source, reply, SOURCE_PROMPT, s ?? { unread: why(reply) });
      run.doubts.push(...doubts);
    }
    run.remarks = slow.length === 1 ? [`One check thought it needs about ${Math.round(slow[0]!)} seconds; ${ALLOWED[run.slot.kind]} are allowed.`] : [];
    if (slow.length >= 2) {
      run.outcome = 'ended';
      run.ended = { stage: 'solve', reason: `Too long for the time: ${slow.length} checks put it at about ${slow.map((s) => Math.round(s)).join(' and ')} seconds, and ${ALLOWED[run.slot.kind]} are allowed.` };
    }
  }
}

/** Ask for a ruling on some questions: those with a doubt, and the spot checks. A question whose ruling cannot be read has none. */
export async function lookAgain(runs: readonly SlotRun[], models: FlowModels, ctx: FlowContext, send: Send, again = ''): Promise<void> {
  const { full } = models;
  if (!full || runs.length === 0) return;
  const news = (run: SlotRun): NewsItem | undefined => (run.slot.newsId ? ctx.news?.get(run.slot.newsId) : undefined);
  const id = (run: SlotRun) => `second-${run.slot.id}${again}`;
  const replies = await send('second-look', full.secondLook, SECOND_PROMPT, runs.map((run) => secondLookRequest(id(run), questionOf(run), run.slot.level, run.doubts, ctx.sources!, ctx.checks.labs, full.secondLook, { skill: run.slot.skill, ...(news(run) ? { news: news(run) } : {}) })), 2500);
  for (const run of runs) {
    const reply = replies.get(id(run));
    const ruling: SecondLook | null = reply ? readSecondLook(reply, ctx.sources!, ctx.checks.labs) : null;
    run.ruling = ruling;
    noteCheck(run, 'second-look', ruling?.ruling === 'key right', full.secondLook, reply, SECOND_PROMPT, { ...(ruling ?? { unread: why(reply) }), ...(run.spotCheck ? { spotCheck: true } : {}), asked: run.doubts });
  }
}

/** The question with a second look's fix put in, or null when the fix changes nothing. */
export function mended(question: QuestionText, fix: SecondLook['fix']): QuestionText | null {
  const out: QuestionText = { ...question, stem: fix.stem || question.stem };
  if (question.format === 'short_answer') {
    const add = (list: string[], more: string[]) => [...list, ...more.filter((m) => !list.some((l) => l.toLowerCase() === m.toLowerCase()))];
    out.accept = add(question.accept, fix.accept);
    out.reject = add(question.reject, fix.reject);
  }
  return questionHash(out) === questionHash(question) ? null : out;
}
