/**
 * Stage E, between the first pass and the closer look: which answer keys are disputed, and how.
 *
 * The solver's answer is held against every answer line DOE printed for the question. Rebound's answer checker decides
 * first; what it does not accept goes to the matcher (steps/match.ts), which is the model on this computer here, so that
 * nothing is paid for. What is then left over is sorted by what it would mean:
 *
 *  1. **answer**: the solver's answer is another one. A wrong key looks like this, and so does a solver's own mistake.
 *  2. **fault**: it gave the key's answer, or none, but says that the question states something false, that no answer is
 *     right, or that its values cannot all be true.
 *  3. **second**: it gave the key's answer, and thinks that another could be defended or the wording read two ways. DOE's
 *     questions draw this often, and it seldom means a wrong key.
 *
 * A question that DOE printed more than once with different answers is listed too: no model is needed to see that.
 */
import type { Question } from '../../../src/core/schema';
import type { LibraryQuestion } from '../library';
import { LOCAL_MODEL, type ModelReply, type ModelRequest } from '../llm';
import { matchRequest, settled, type Match } from '../steps/match';
import { compare, readSolution, type ProblemKind, type Solution } from '../steps/solve';
import { plain } from '../text';
import { otherAnswersToAsk, solverDoubts } from '../verify';
import type { Case } from './look';
import type { Asked } from './pass';

export type Group = 'answer' | 'fault' | 'second';

export interface Dispute {
  group: Group;
  case: Case;
  /** The wording it was asked in: another printed question may share it, with another key. */
  asked: string;
  /** What the solver said, and how sure it was, from 1 to 5. */
  said: string;
  confidence: number;
}

/** Faults that would make a key wrong, and not only a question loose. */
const SERIOUS: ReadonlySet<ProblemKind> = new Set<ProblemKind>(['no-answer', 'factual', 'inconsistent']);

/** One printed question with the solver's work on its wording. */
export interface Solved {
  x: LibraryQuestion;
  /** The wording it was asked in (pass.ts, Asked). */
  asked: string;
  solution: Solution;
}

export function solvedSoFar(asked: readonly Asked[], replies: ReadonlyMap<string, ModelReply>): Solved[] {
  return asked.flatMap((a) => {
    const reply = replies.get(a.id);
    const solution = reply ? readSolution(reply) : null;
    return solution ? a.printed.map((x) => ({ x, asked: a.id, solution })) : [];
  });
}

/** What the matcher has to be asked: whether the solver's answer is the key's, and whether each other answer it named is. */
export function matcherRequests(solved: readonly Solved[], model = LOCAL_MODEL): ModelRequest[] {
  return solved.flatMap(({ x, solution }) => {
    const q = x.question;
    if (q.format !== 'short_answer') return [];
    const own = compare(q, solution) !== 'agrees' ? [matchRequest(`m-${q.id}`, q, solution.answer, x.level, model)] : [];
    return [...own, ...otherAnswersToAsk(q, solution).map((other, i) => matchRequest(`o-${q.id}-${i + 1}`, q, other, x.level, model))];
  });
}

/** Everything a solver disputes, the likeliest first: by group, and then by how sure it was. */
export function disputesIn(solved: readonly Solved[], matches: ReadonlyMap<string, Match | null>): Dispute[] {
  const out: Dispute[] = [];
  for (const { x, asked, solution } of solved) {
    const q = x.question;
    const match = matches.get(`m-${q.id}`) ?? null;
    const others = q.format === 'short_answer' ? otherAnswersToAsk(q, solution).filter((_, i) => matches.get(`o-${q.id}-${i + 1}`)?.verdict !== 'accept') : solution.otherAnswers;
    // How long it takes is no fault of a key.
    const problems = solution.problems.filter((p) => p.kind !== 'too-slow');
    const findings = solverDoubts(q, q, { ...solution, problems }, match, others, { time: false });
    if (!findings.length) continue;
    const verdict = settled(compare(q, solution), match);
    const group: Group = verdict !== 'agrees' ? 'answer' : problems.some((p) => SERIOUS.has(p.kind)) ? 'fault' : 'second';
    out.push({ group, case: { id: q.id, level: x.level, question: q, ...(x.year ? { year: x.year } : {}), findings }, asked, said: q.format === 'multiple_choice' ? `${solution.letter}) ${solution.answer}` : solution.answer, confidence: solution.confidence });
  }
  const order: Group[] = ['answer', 'fault', 'second'];
  return out.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || b.confidence - a.confidence || a.case.id.localeCompare(b.case.id));
}

/** Questions DOE printed more than once, word for word, with answers that are not the same. */
export function printedTwoWays(asked: readonly Asked[]): Array<Array<{ id: string; key: string }>> {
  const key = (q: Question) => (q.format === 'multiple_choice' ? String(q.answerLetter) : plain(q.answer));
  return asked.filter((a) => new Set(a.printed.map((x) => key(x.question))).size > 1).map((a) => a.printed.map((x) => ({ id: x.question.id, key: x.question.answerRaw || x.question.answer })));
}
