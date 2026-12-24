/**
 * Stage E, first pass: every question DOE has published, answered blind by the model on this computer.
 *
 * DOE's answer keys are nearly always right, but not always: seven misprinted letters have been corrected so far
 * (src/core/importers/doeErrata.ts). This looks for the others. A solver that has only the question answers it, in the
 * words of the trial that measured it (trials/doe.ts). It answers quickly first. Where a quick answer is the key's, two
 * have come to the same answer apart from each other, and more thought would add nothing. Where it is not, the solver
 * takes its time, as it did in the trial, and what is still disputed goes on to closer checks (check.ts).
 *
 * High school comes first, and the newest sets before the old ones, since those are what a team practises from.
 *
 * It is made to share the computer. It sends one question at a time, so anything else that asks the model waits for one
 * answer at most. When REBOUND_PAUSE_FILE names a JSON file whose "mode" is "game" or "heavy", it waits until that has
 * passed. When the model is switched off, it tries again every five minutes.
 *
 * What it keeps goes in the question bank's folder (private-data/gen/doe-check), or where REBOUND_DOE_CHECK points. That
 * is every reply, since the whole library takes the model more than a day.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Level, Question } from '../../../src/core/schema';
import { BANK_DIR } from '../ledger';
import type { LibraryQuestion } from '../library';
import { KeyError, LOCAL_MODEL, run, Spend, type ModelApi, type ModelReply, type ModelRequest } from '../llm';
import { localApi } from '../local';
import { solveRequest } from '../steps/solve';

export const CHECK_DIR = process.env.REBOUND_DOE_CHECK ? path.resolve(process.env.REBOUND_DOE_CHECK) : path.join(BANK_DIR, 'doe-check');

/** A question to ask, once however often DOE printed it. */
export interface Asked {
  /** The first place it was printed in, which names it here. */
  id: string;
  level: Level;
  question: Question;
  /** Every place it was printed in, this one included. */
  printed: LibraryQuestion[];
}

/** Why a question cannot be put to a model that has only words, or null. */
export function unaskable(q: Question): string | null {
  if (!q.stem.trim()) return 'its text is missing';
  if (!q.answer.trim()) return 'its answer is missing';
  if (q.format === 'multiple_choice' && (!q.choices || !q.answerLetter || Object.values(q.choices).some((c) => !c.trim()))) return 'a choice or its letter is missing';
  if (q.visual || q.figure) return 'it needs its picture';
  return null;
}

const wording = (q: Question) => [q.format, q.stem, ...Object.values(q.choices ?? {})].join('\n').replace(/[^\S\n]+/g, ' ').trim().toLowerCase();

/** The library in the order it is asked: high school first, the newest sets first, each wording once. */
export function toAsk(library: readonly LibraryQuestion[]): { asked: Asked[]; left: Array<{ id: string; why: string }> } {
  const left: Array<{ id: string; why: string }> = [];
  const found = new Map<string, Asked>();
  const rank = (x: LibraryQuestion) => (x.level === 'HS' ? 0 : 1);
  const ordered = library.map((x, i) => ({ x, i })).sort((a, b) => rank(a.x) - rank(b.x) || (b.x.year ?? 0) - (a.x.year ?? 0) || a.i - b.i);
  for (const { x } of ordered) {
    const why = unaskable(x.question);
    if (why) {
      left.push({ id: x.question.id, why });
      continue;
    }
    const words = wording(x.question);
    const same = found.get(words);
    if (same) same.printed.push(x);
    else found.set(words, { id: x.question.id, level: x.level, question: x.question, printed: [x] });
  }
  return { asked: [...found.values()], left };
}

/** `quick` has the solver think little. Without it the request is the one the trial measured. */
export const solveRequests = (asked: readonly Asked[], quick = false): ModelRequest[] => asked.map((a) => ({ ...solveRequest(a.id, a.question, a.level, LOCAL_MODEL), ...(quick ? { effort: 'low' as const } : {}) }));

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Whether the computer is wanted for something else, by the file REBOUND_PAUSE_FILE names. A file that cannot be read stops nothing. */
export function wantedElsewhere(file = process.env.REBOUND_PAUSE_FILE): boolean {
  if (!file) return false;
  try {
    return ['game', 'heavy'].includes(String((JSON.parse(readFileSync(file, 'utf8')) as { mode?: unknown }).mode));
  } catch {
    return false;
  }
}

export interface Patience {
  busy?: () => boolean;
  /** Milliseconds between looks while the computer is wanted elsewhere, and between tries while the model is off. */
  look?: number;
  retry?: number;
  log?: (line: string) => void;
}

/** The same model, asked only while the computer is free. */
export function considerate(api: ModelApi, { busy = wantedElsewhere, look = 60_000, log = () => {} }: Patience = {}): ModelApi {
  return {
    ...api,
    async create(params) {
      if (busy()) {
        log('Paused: the computer is wanted for something else.');
        while (busy()) await wait(look);
        log('Going on.');
      }
      return api.create(params);
    },
  };
}

/** Send requests to the model on this computer until each has a reply, however often the model is switched off meanwhile. A reply that failed is asked for `tries` times. */
export async function runPatiently(dir: string, requests: readonly ModelRequest[], api: ModelApi = localApi(), patience: Patience = {}, tries = 3): Promise<Map<string, ModelReply>> {
  const { retry = 5 * 60_000, log = () => {} } = patience;
  mkdirSync(dir, { recursive: true });
  // Nothing here costs money: the record of calls is kept with the replies, and its limit is nothing.
  const spend = new Spend(path.join(dir, 'calls.jsonl'), 0);
  for (let n = 1; ; ) {
    try {
      const replies = await run(considerate(api, patience), requests, { dir, mode: 'live', spend, expectedOutputTokens: 700, concurrency: 1, log });
      if (n++ >= tries || !requests.some((r) => replies.get(r.id)?.outcome === 'error')) return replies;
    } catch (err) {
      if (!(err instanceof KeyError)) throw err;
      log(`${err.message} Trying again in ${Math.round(retry / 60_000)} minutes.`);
      await wait(retry);
    }
  }
}

/** How far the pass is, and how long the rest should take at the pace of the last few hundred replies. */
export function progress(requests: readonly ModelRequest[], replies: ReadonlyMap<string, ModelReply>) {
  const mine = requests.map((r) => replies.get(r.id)).filter((r): r is ModelReply => !!r);
  const done = mine.filter((r) => r.outcome !== 'error');
  const times = mine.map((r) => Date.parse(r.at)).sort((a, b) => a - b).slice(-300);
  // The middle gap, not the mean, so that a pause does not count.
  const gaps = times.slice(1).map((t, i) => t - times[i]!).sort((a, b) => a - b);
  const mean = gaps.slice(0, Math.ceil(0.98 * gaps.length)).reduce((a, g) => a + g, 0) / Math.max(1, Math.ceil(0.98 * gaps.length));
  return { of: requests.length, answered: done.length, failed: mine.length - done.length, secondsEach: Math.round(mean / 100) / 10, hoursLeft: Math.round(((requests.length - done.length) * mean) / 360_000) / 10, last: times.length ? new Date(times.at(-1)!).toISOString() : null };
}
