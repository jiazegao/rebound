/**
 * The blind test of a run's rounds (stage C's last step): are the questions as sound, as hard and as new as they have
 * to be, by measures that had no part in making them?
 *
 *   npx tsx scripts/gen/trials/blind.ts --name pilot --test  [--stage c]              (solvers and rater, beside DOE's questions)
 *   npx tsx scripts/gen/trials/blind.ts --name pilot --audit [--auditor <model>]      (originality)
 *   npx tsx scripts/gen/trials/blind.ts --name pilot --audit --auditor <another> --confirm <the first>
 *
 * **--test.** For each question placed in the run's rounds a DOE question is drawn from rounds 11 and later of the
 * 2014–22 sets, of the same category and kind. The two sets are shuffled together under numbers that say nothing of
 * where a question comes from, and both solvers answer all of them, each question alone. Every question that was kept
 * has had both solvers agree with it once, or the second look overrule them, so the agreement counted then means
 * little: asked again, they are a fair measure, and DOE's questions beside them say what is usual. The rater scores
 * both sets the same way. What the solvers now doubt is put to the second look, and a person reads what it rules.
 *
 * **--audit.** A model that took no part in the screening judges each question against the library, with a wider
 * search than the pipeline's: the question's words, the fact it tests as the writer first put it, and the claim the
 * source check stated. Two of the pilot's 63 labelled pairs were one fact in different words, which a search over the
 * question's own words cannot find.
 *
 * An auditor's word is not the last: judges disagree about what counts as the same fact. With --confirm a second auditor
 * is asked about the questions the first called repeats, without being told that they were.
 *
 * What each question is stays in the bank folder. The summary in data/trials/ has counts and costs only. The scores of
 * DOE's questions are kept there too, by their public ids (doe-rate.<rater>.blind-<run>.json): each test adds to what a
 * round is held to (assemble.ts, doeReference).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CoreSubject, Question, QuestionKind } from '../../../src/core/schema';
import type { DoeRating } from '../assemble';
import { BANK_DIR, readLedger } from '../ledger';
import { eligible, loadLibrary, tierOf, type LibraryQuestion } from '../library';
import { LOCAL_MODEL, modelFamily, type ModelApi, type ModelReply } from '../llm';
import { formerLabNames, loadLabs } from '../labs';
import { MODELS } from '../round';
import { buildIndex, neighbours, type Query } from '../search';
import { loadSources } from '../sources';
import { isRepeat, JUDGE_PROMPT, judgeRequest, readJudgment, type Judgment } from '../steps/judge';
import { MATCH_PROMPT, matchRequest, readMatch, settled } from '../steps/match';
import { RATE_PROMPT, rateRequest, readRating } from '../steps/rate';
import { readSecondLook, SECOND_PROMPT, secondLookRequest } from '../steps/second';
import { onOneLine } from '../steps/show';
import { compare, readSolution, SOLVE_PROMPT, solveRequest, type Solution } from '../steps/solve';
import type { BankRecord, QuestionText } from '../types';
import { otherAnswersToAsk, solverDoubts } from '../verify';
import { perCall, runTrial, seeded, seedOf, shuffled, trial, trialArgs, writeSummary, type TrialArgs } from './common';
import { anchorsFor, sampleDoe } from './doe';

/** A question of the test, under a number that does not say where it is from. */
export interface Item {
  id: string;
  from: 'ours' | 'doe';
  /** Its bank id, or DOE's. */
  source: string;
  question: QuestionText;
  subject: CoreSubject;
  kind: QuestionKind;
  record?: BankRecord;
}

/** The questions a run placed in its rounds. */
export function placedOf(records: readonly BankRecord[], name: string): BankRecord[] {
  return records.filter((r) => r.made.run === name && r.place && r.status !== 'rejected');
}

/**
 * Our questions and DOE's, shuffled together. DOE's are matched by category and kind, one for one, from its later
 * rounds, leaving out those the rater is shown as anchors and those the models were measured on.
 */
export function mixed(placed: readonly BankRecord[], library: readonly LibraryQuestion[], exclude: ReadonlySet<string>, seed: string): Item[] {
  const pool = eligible(library).filter((x) => x.level === placed[0]?.level && tierOf(x.round) === 'late' && !exclude.has(x.question.id));
  const taken = new Set<string>();
  const doe = placed.map((r): Omit<Item, 'id'> => {
    const { subject, kind } = r.question;
    const cell = shuffled(pool.filter((x) => x.question.subject === subject && x.question.kind === kind && !taken.has(x.question.id)), seeded(seedOf(`${seed}/${r.id}`)));
    const q = cell[0]?.question;
    if (!q) throw new Error(`No DOE question is left to set beside a ${subject} ${kind}.`);
    taken.add(q.id);
    return { from: 'doe', source: q.id, question: q, subject: subject as CoreSubject, kind };
  });
  const ours = placed.map((r): Omit<Item, 'id'> => ({ from: 'ours', source: r.id, question: r.question, subject: r.question.subject as CoreSubject, kind: r.question.kind, record: r }));
  return shuffled([...ours, ...doe], seeded(seedOf(`${seed}/order`))).map((item, i) => ({ id: `q${String(i + 1).padStart(3, '0')}`, ...item }));
}

const share = (part: number, whole: number) => (whole ? Math.round((1000 * part) / whole) / 1000 : 0);
const mean = (xs: readonly number[]) => (xs.length ? Math.round((100 * xs.reduce((a, b) => a + b, 0)) / xs.length) / 100 : null);

interface Row {
  solution: Solution | null;
  verdict: 'agrees' | 'close' | 'disagrees' | 'none';
  doubts: string[];
}

/** One solver's answers to every item, and the doubts they raise. */
async function solveAll(items: readonly Item[], solver: string, name: string, args: TrialArgs, api?: ModelApi) {
  const requests = items.map((i) => solveRequest(i.id, i.question, 'HS', solver));
  const replies = await runTrial(`${name}/solve-${solver}-${SOLVE_PROMPT}`, requests, args, 900, api, true);
  const solutions = new Map(items.map((i) => [i.id, replies.get(i.id) ? readSolution(replies.get(i.id)!) : null]));
  const disputed = items.filter((i) => solutions.get(i.id) && i.question.format === 'short_answer' && compare(i.question, solutions.get(i.id)!) !== 'agrees');
  const others = items.flatMap((i) => (solutions.get(i.id) ? otherAnswersToAsk(i.question, solutions.get(i.id)!).map((answer, n) => ({ i, answer, id: `o-${i.id}-${n + 1}` })) : []));
  const asked = [...disputed.map((i) => matchRequest(`m-${i.id}`, i.question, solutions.get(i.id)!.answer, 'HS', MODELS.matcher)), ...others.map((o) => matchRequest(o.id, o.i.question, o.answer, 'HS', MODELS.matcher))];
  const matches = asked.length ? await runTrial(`${name}/match-${MODELS.matcher}-${MATCH_PROMPT}-on-${solver}`, asked, args, 150, api) : new Map<string, ModelReply>();
  const ruling = (id: string) => (matches.get(id) ? readMatch(matches.get(id)!) : null);
  const rows = new Map(items.map((i): [string, Row] => {
    const solution = solutions.get(i.id) ?? null;
    if (!solution) return [i.id, { solution, verdict: 'none', doubts: ['A solver gave no answer.'] }];
    const match = ruling(`m-${i.id}`);
    const left = i.question.format === 'short_answer' ? others.filter((o) => o.i === i && ruling(o.id)?.verdict !== 'accept').map((o) => o.answer) : undefined;
    return [i.id, { solution, verdict: settled(compare(i.question, solution), match), doubts: solverDoubts(i, i.question, solution, match, left, { who: solver === LOCAL_MODEL ? 'A second solver' : 'A solver' }) }];
  }));
  return { rows, calls: perCall([...requests.map((r) => replies.get(r.id)), ...asked.map((r) => matches.get(r.id))].filter((r): r is ModelReply => !!r)) };
}

export async function blindTest(name: string, args: TrialArgs, api?: ModelApi) {
  const library = loadLibrary();
  const placed = placedOf(readLedger(), name);
  if (placed.length === 0) throw new Error(`The run "${name}" has no questions placed in a round.`);
  const inSample = new Set(sampleDoe(library).map((s) => s.id));
  const anchors = new Map([...new Set(placed.map((r) => r.question.subject as CoreSubject))].map((s) => [s, anchorsFor(library, 'HS', s, inSample)]));
  const exclude = new Set([...inSample, ...[...anchors.values()].flatMap((a) => [...a.early, ...a.late].map((q) => q.id))]);
  const all = mixed(placed, library, exclude, `blind/${name}`);
  const items = args.limit ? all.slice(0, args.limit) : all;
  const folder = `blind-${name}`;

  const [first, second] = await Promise.all([solveAll(items, MODELS.checker, folder, args, api), solveAll(items, MODELS.full!.secondSolver, folder, args, api)]);
  const rates = items.map((i) => rateRequest(i.id, i.question, 'HS', anchors.get(i.subject)!, MODELS.checker));
  const rateReplies = await runTrial(`${folder}/rate-${MODELS.checker}-${RATE_PROMPT}`, rates, args, 300, api, true);
  const score = (i: Item) => (rateReplies.get(i.id) ? (readRating(rateReplies.get(i.id)!)?.score ?? null) : null);

  // What either solver now doubts in ours is ruled on once more, with both solvers' words. DOE's own are only counted.
  const doubted = items.filter((i) => i.from === 'ours' && (first.rows.get(i.id)!.doubts.length || second.rows.get(i.id)!.doubts.length));
  const looks = doubted.map((i) => secondLookRequest(i.id, i.question, 'HS', [...first.rows.get(i.id)!.doubts, ...second.rows.get(i.id)!.doubts], loadSources(), loadLabs(), MODELS.full!.secondLook, { ...(i.record?.slot?.skill ? { skill: i.record.slot.skill } : {}) }));
  const lookReplies = looks.length ? await runTrial(`${folder}/second-${MODELS.full!.secondLook}-${SECOND_PROMPT}`, looks, args, 2500, api, true) : new Map<string, ModelReply>();
  const rulings = new Map(doubted.map((i) => [i.id, lookReplies.get(i.id) ? readSecondLook(lookReplies.get(i.id)!, loadSources(), loadLabs()) : null]));

  const view = (from: Item['from']) => {
    const mine = items.filter((i) => i.from === from);
    const solver = (rows: typeof first.rows) => {
      const rs = mine.map((i) => rows.get(i.id)!);
      return { agrees: share(rs.filter((r) => r.verdict === 'agrees').length, rs.length), disagrees: rs.filter((r) => r.verdict === 'disagrees').length, doubted: share(rs.filter((r) => r.doubts.length).length, rs.length), difficulty: mean(rs.flatMap((r) => (r.solution ? [r.solution.difficulty] : []))), seconds: mean(rs.flatMap((r) => (r.solution ? [r.solution.seconds] : []))) };
    };
    const scores = mine.map(score).filter((s): s is number => s !== null);
    return { questions: mine.length, firstSolver: solver(first.rows), secondSolver: solver(second.rows), bothDisagree: mine.filter((i) => first.rows.get(i.id)!.verdict === 'disagrees' && second.rows.get(i.id)!.verdict === 'disagrees').length, onlySecondDoubts: mine.filter((i) => !first.rows.get(i.id)!.doubts.length && second.rows.get(i.id)!.doubts.length).length, rating: { mean: mean(scores), shares: [1, 2, 3, 4, 5].map((s) => share(scores.filter((x) => x === s).length, scores.length)) } };
  };
  const ours = view('ours');
  const doe = view('doe');
  const labs = loadLabs();
  const ruled = [...rulings.values()];
  const summary = {
    about: 'The blind test of a run\'s rounds (scripts/gen/trials/blind.ts --test): its questions and as many of DOE\'s from rounds 11 and later of the 2014–22 sets, matched by category and kind, shuffled together, answered by both solvers and rated by the pipeline\'s rater, each question alone. "ruled" is the second look at every question of ours that either solver now doubted. The questions are unreleased and are not in this file.',
    name,
    run: new Date().toISOString().slice(0, 10),
    solvers: { first: MODELS.checker, second: MODELS.full!.secondSolver },
    ours,
    doe,
    ratingGap: ours.rating.mean !== null && doe.rating.mean !== null ? Math.round(100 * (ours.rating.mean - doe.rating.mean)) / 100 : null,
    ruled: { asked: doubted.length, keyRight: ruled.filter((r) => r?.ruling === 'key right').length, keyWrong: ruled.filter((r) => r?.ruling === 'key wrong').length, ambiguous: ruled.filter((r) => r?.ruling === 'ambiguous').length, unread: ruled.filter((r) => !r).length },
    formerLabNames: placed.filter((r) => formerLabNames(r.question.stem, labs).length).length,
    calls: { first: first.calls, second: second.calls, rate: perCall(rates.map((r) => rateReplies.get(r.id)).filter((r): r is ModelReply => !!r)), secondLook: perCall(looks.map((r) => lookReplies.get(r.id)).filter((r): r is ModelReply => !!r)) },
  };
  keep(name, 'blind-test', items.map((i) => ({ id: i.id, from: i.from, source: i.source, first: first.rows.get(i.id), second: second.rows.get(i.id), rating: score(i), ruling: rulings.get(i.id) })));
  const line = (who: string, v: typeof ours) => `  ${who}: first solver agrees ${(100 * v.firstSolver.agrees).toFixed(1)}%, doubts ${(100 * v.firstSolver.doubted).toFixed(1)}%; second agrees ${(100 * v.secondSolver.agrees).toFixed(1)}%, doubts ${(100 * v.secondSolver.doubted).toFixed(1)}%; both disagree with the key ${v.bothDisagree}; mean rating ${v.rating.mean}`;
  console.log(`\nBlind test of ${name}: ${ours.questions} of ours, ${doe.questions} of DOE's.\n${line('Ours', ours)}\n${line('DOE', doe)}\n  Rating gap ${summary.ratingGap}. Second look at the ${doubted.length} of ours now doubted: ${JSON.stringify(summary.ruled)}. Former lab names: ${summary.formerLabNames}.`);
  if (!args.limit) {
    writeSummary(`doe-rate.${MODELS.checker}.blind-${name}`, controlRatings(name, items.map((i) => ({ item: i, score: score(i) }))));
    console.log(`Summary: ${path.relative(process.cwd(), writeSummary(`blind.${name}`, summary))}`);
  }
  return summary;
}

/** The rater's scores for DOE's questions in a blind test, in the shape of its trial on the DOE sample (doe.ts --rate). */
export function controlRatings(name: string, rated: ReadonlyArray<{ item: Pick<Item, 'from' | 'source' | 'subject' | 'kind'>; score: number | null }>) {
  const results = rated.filter(({ item }) => item.from === 'doe').map(({ item, score }): DoeRating => ({ id: item.source, level: 'HS', tier: 'late', subject: item.subject, kind: item.kind, score }));
  return { about: 'The rater\'s scores for the DOE questions set beside a run in its blind test (scripts/gen/trials/blind.ts --test), as in doe-rate.*.json: rounds 11 and later of the 2014–22 sets. Rounds are held to these and the trial\'s together.', name, model: MODELS.checker, prompt: RATE_PROMPT, results: results.sort((a, b) => a.id.localeCompare(b.id)) };
}

/** How deep each of the audit's searches goes. The pipeline's own takes 20 from each list, for the question's words alone. */
export const AUDIT_TOP = 20;

/** The library questions an auditor is shown: the nearest to the question, to the idea it came from and to its claim, without repeats. */
export function auditList(record: BankRecord, index: ReturnType<typeof buildIndex>): string[] {
  const { question: q, idea } = record;
  const claim = (record.checks.source?.details as { claim?: string } | undefined)?.claim ?? '';
  const queries: Query[] = [{ stem: q.stem, answer: q.answer, ...(q.choices ? { choices: q.choices } : {}) }];
  if (idea) queries.push({ stem: `${idea.fact} ${idea.cue}`, answer: q.answer });
  if (claim) queries.push({ stem: claim, answer: q.answer });
  if (record.reasons?.why) queries.push({ stem: record.reasons.why, answer: q.answer });
  return [...new Set(queries.flatMap((query) => neighbours(index, query, AUDIT_TOP).map((n) => n.id)))];
}

/** `confirm` names an earlier auditor: only the questions it called repeats are asked about. */
export async function audit(name: string, auditor: string, args: TrialArgs, api?: ModelApi, confirm?: string) {
  const screeners = new Set([MODELS.writer, MODELS.ideaJudge, MODELS.checker].map(modelFamily));
  if (screeners.has(modelFamily(auditor))) throw new Error(`${auditor} is of a family that wrote or screened these questions, so it cannot audit them.`);
  const questions: Question[] = loadLibrary().map((x) => x.question);
  const index = buildIndex(questions);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const placed = placedOf(readLedger(), name);
  if (placed.length === 0) throw new Error(`The run "${name}" has no questions placed in a round.`);
  const flagged = confirm ? new Set((JSON.parse(readFileSync(path.join(BANK_DIR, 'rounds', name, `audit-${confirm}.json`), 'utf8')) as Array<{ id: string; judgment: Judgment | null }>).filter((r) => r.judgment && isRepeat(r.judgment.relation)).map((r) => r.id)) : null;
  const asked = flagged ? placed.filter((r) => flagged.has(r.id)) : placed;
  const some = args.limit ? asked.slice(0, args.limit) : asked;
  const lists = new Map(some.map((r) => [r.id, auditList(r, index).map((id) => ({ id, line: onOneLine(id, byId.get(id)!) }))]));
  const requests = some.map((r) => judgeRequest(r.id, r.question, lists.get(r.id)!, auditor));
  const replies = await runTrial(`blind-${name}/audit-${auditor}-${JUDGE_PROMPT}`, requests, args, 900, api);
  const judged = new Map<string, Judgment | null>(some.map((r) => [r.id, replies.get(r.id) ? readJudgment(replies.get(r.id)!, lists.get(r.id)!) : null]));
  const repeats = some.filter((r) => judged.get(r.id) && isRepeat(judged.get(r.id)!.relation));
  const relations: Record<string, number> = {};
  for (const j of judged.values()) relations[j?.relation ?? 'unread'] = (relations[j?.relation ?? 'unread'] ?? 0) + 1;
  // A repeat the pipeline's own search never showed its judge is the search's miss; one it did show is the judge's.
  const shown = (r: BankRecord, id: string) => neighbours(index, { stem: r.question.stem, answer: r.question.answer, ...(r.question.choices ? { choices: r.question.choices } : {}) }).some((n) => n.id === id);
  const summary = {
    about: 'The originality audit of a run\'s rounds (scripts/gen/trials/blind.ts --audit): a model that took no part in the screening judges each question against the library questions nearest to its words, its idea and its claim. "same" and "reversed" are repeats. The questions are unreleased and are not in this file.',
    name,
    auditor,
    ...(confirm ? { onlyWhatWasFlaggedBy: confirm } : {}),
    prompt: JUDGE_PROMPT,
    run: new Date().toISOString().slice(0, 10),
    questions: some.length,
    relations,
    repeats: repeats.length,
    ofThemNeverShownToTheScreen: repeats.filter((r) => !shown(r, judged.get(r.id)!.match)).length,
    libraryQuestionsShown: Math.round([...lists.values()].reduce((a, l) => a + l.length, 0) / Math.max(1, lists.size)),
    calls: perCall(requests.map((r) => replies.get(r.id)).filter((r): r is ModelReply => !!r)),
  };
  keep(name, `audit-${auditor}`, some.map((r) => ({ id: r.id, judgment: judged.get(r.id) })));
  console.log(`\nAudit of ${name} by ${auditor}: ${JSON.stringify(relations)}; ${repeats.length} repeats, ${summary.ofThemNeverShownToTheScreen} of them never shown to the pipeline's own judge.${repeats.map((r) => `\n  ${r.id}${r.place ? ` (${r.place.slot})` : ''}: ${judged.get(r.id)!.relation}, ${judged.get(r.id)!.match}`).join('')}`);
  if (!args.limit) console.log(`Summary: ${path.relative(process.cwd(), writeSummary(`audit.${name}.${auditor}${confirm ? '.confirm' : ''}`, summary))}`);
  return { summary, repeats: repeats.map((r) => ({ record: r, judgment: judged.get(r.id)! })) };
}

/** Results by question, for the bank folder only. */
function keep(name: string, what: string, rows: unknown): void {
  const dir = path.join(BANK_DIR, 'rounds', name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${what}.json`), `${JSON.stringify(rows, null, 1)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  trial(async () => {
    const argv = process.argv.slice(2);
    const value = (name: string, fallback = '') => {
      const i = argv.indexOf(`--${name}`);
      return i >= 0 && argv[i + 1] ? argv[i + 1]! : fallback;
    };
    const args = trialArgs({ model: '', mode: 'live' });
    const name = value('name');
    if (!name) throw new Error('--name says which run to test.');
    if (args.flags.has('test')) await blindTest(name, args);
    else if (args.flags.has('audit')) await audit(name, value('auditor', LOCAL_MODEL), args, undefined, value('confirm') || undefined);
    else console.error('Say which: --test or --audit.');
  });
}
