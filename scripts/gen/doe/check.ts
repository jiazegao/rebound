/**
 * Stage E: a pass over every question DOE has published, for answer keys that look wrong.
 *
 *   npx tsx scripts/gen/doe/check.ts                 (npm run gen:doe; goes on from where it stopped, and costs nothing)
 *   npx tsx scripts/gen/doe/check.ts --level hs      (one level only; high school comes first in any case)
 *   npx tsx scripts/gen/doe/check.ts --status        (how far it is, and what it has found)
 *   … --way hermes                                   (look things up with Hermes Agent, and not on Wikipedia)
 *
 * Every step is the model on this computer. For each level:
 *
 *  1. it answers each question blind, quickly (pass.ts);
 *  2. what is not the key's answer, by the answer checker and then by the matcher, it answers again with care;
 *  3. what is still disputed it looks at closely, with the answer line in view and a source to look things up in (look.ts);
 *  4. a key it then doubts it looks at once more, from the start. Two rulings of "key wrong" weigh more than one.
 *
 * What is left is a list (findings-hs.json, findings-ms.json), the likeliest first. Claude agents judge it next (agents.ts),
 * and then a person decides (list.ts). Nothing on it is an error in DOE's keys until a person has looked: the solver, the
 * matcher and the closer look are one model, and can share one mistake.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Level } from '../../../src/core/schema';
import { loadLabs, type LabTable } from '../labs';
import { loadLibrary } from '../library';
import { LOCAL_MODEL, savedReplies, type ModelApi, type ModelReply } from '../llm';
import { localApi } from '../local';
import { loadSources, type SourceLists } from '../sources';
import { MATCH_PROMPT, readMatch, type Match } from '../steps/match';
import { SOLVE_PROMPT } from '../steps/solve';
import { trial } from '../trials/common';
import { disputesIn, matcherRequests, printedTwoWays, solvedSoFar, type Dispute, type Solved } from './disputes';
import { askHermes, lookAt, lookPrompt, savedLooks, SEARCHES, usable, type Ask, type Kept, type Look, type Way } from './look';
import { askWithLookups, wikipedia } from './lookup';
import { CHECK_DIR, runPatiently, solveRequests, toAsk, wantedElsewhere, type Asked, type Patience } from './pass';

export interface Tools {
  api: ModelApi;
  /** The model with something to look things up in. */
  ask: Ask;
  way: Exclude<Way, 'closed'>;
  lists: SourceLists;
  labs: LabTable;
  dir: string;
  patience: Patience;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Where each step keeps its replies. A changed prompt starts a folder of its own. */
export const folders = (dir: string, way: Way) => ({
  quick: path.join(dir, `quick-${LOCAL_MODEL}-${SOLVE_PROMPT}`),
  careful: path.join(dir, `solve-${LOCAL_MODEL}-${SOLVE_PROMPT}`),
  matchQuick: path.join(dir, `match-quick-${LOCAL_MODEL}-${MATCH_PROMPT}`),
  matchCareful: path.join(dir, `match-careful-${LOCAL_MODEL}-${MATCH_PROMPT}`),
  look: path.join(dir, `look-${way}-${lookPrompt(way)}`, 'replies.jsonl'),
  lookAgain: path.join(dir, `look-${way}-${lookPrompt(way)}`, 'again.jsonl'),
});

const answered = (replies: ReadonlyMap<string, ModelReply>, id: string) => replies.get(id)?.outcome === 'ok';

async function matched(dir: string, solved: readonly Solved[], { api, patience }: Tools): Promise<Map<string, Match | null>> {
  const requests = matcherRequests(solved);
  const replies = requests.length ? await runPatiently(dir, requests, api, patience) : new Map<string, ModelReply>();
  return new Map(requests.map((r) => [r.id, replies.get(r.id) ? readMatch(replies.get(r.id)!) : null]));
}

/** Steps 1 and 2: what is disputed after a careful answer, and the wordings that got none. */
export async function solveAll(asked: readonly Asked[], tools: Tools): Promise<{ disputes: Dispute[]; unsolved: Asked[]; careful: number }> {
  const { api, patience, dir, way } = tools;
  const log = patience.log ?? (() => {});
  const at = folders(dir, way);
  // What was answered with care before the quick step existed, or in a run that was stopped, needs no quick answer.
  const before = savedReplies(path.join(at.careful, 'replies.jsonl'));
  const quickly = asked.filter((a) => !answered(before, a.id));
  log(`1. ${quickly.length} wordings to answer quickly; ${asked.length - quickly.length} have a careful answer already.`);
  const quick = await runPatiently(at.quick, solveRequests(quickly, true), api, patience);
  const first = solvedSoFar(quickly, quick);
  const firstDisputes = disputesIn(first, await matched(at.matchQuick, first, tools));
  // A second reading DOE's key survives is no reason to ask again: another answer is, or a fault that would make the key wrong.
  const again = new Set(firstDisputes.filter((d) => d.group !== 'second').map((d) => d.asked));
  const carefully = asked.filter((a) => answered(before, a.id) || again.has(a.id) || !answered(quick, a.id));
  log(`2. ${carefully.length - (asked.length - quickly.length)} to answer again with care.`);
  const careful = await runPatiently(at.careful, solveRequests(carefully), api, patience);
  const second = solvedSoFar(carefully, careful);
  const settled = new Set(second.map((s) => s.asked));
  const disputes = [...disputesIn(second, await matched(at.matchCareful, second, tools)), ...firstDisputes.filter((d) => !settled.has(d.asked) && d.group === 'second')];
  return { disputes, unsolved: carefully.filter((a) => !settled.has(a.id)), careful: carefully.length };
}

/** Look at cases until each has been, however often the model or the source goes away meanwhile. */
async function lookPatiently(disputes: readonly Dispute[], file: string, tools: Tools): Promise<Map<string, Kept>> {
  const { ask, way, lists, labs, patience } = tools;
  const { busy = wantedElsewhere, look = 60_000, retry = 5 * 60_000, log = () => {} } = patience;
  const ready = async () => {
    while (busy()) await wait(look);
  };
  const cases = disputes.map((d) => d.case);
  for (let had = -1; ; ) {
    try {
      return await lookAt(cases, file, ask, { way, lists, labs, ready, log });
    } catch (err) {
      const has = [...savedLooks(file).values()].filter(usable).length;
      log(`${err instanceof Error ? err.message : err} Trying again in ${Math.round(retry / 60_000)} minutes${has === had ? ', with nothing new since the last time' : ''}.`);
      had = has;
      await wait(retry);
    }
  }
}

/** What a person should make of it: how strongly the checks hold that a key is wrong. */
export type Standing = 'wrong twice' | 'wrong once' | 'ambiguous' | 'out of date' | 'unsettled';

export interface Found {
  id: string;
  level: Level;
  year?: number;
  standing: Standing;
  /** DOE's answer line as printed. */
  key: string;
  /** What the solver answered, and how sure it was. */
  said: string;
  confidence: number;
  group: Dispute['group'];
  looks: Look[];
}

/** The standing two looks give a key, or null when both, or the only one, hold it right. */
export function standingOf(looks: ReadonlyArray<Look | null>): Standing | null {
  const rulings = looks.map((l) => l?.ruling ?? 'cannot tell');
  const wrong = rulings.filter((r) => r === 'key wrong').length;
  if (wrong >= 2) return 'wrong twice';
  if (rulings.every((r) => r === 'key right')) return null;
  if (wrong === 1) return 'wrong once';
  if (rulings.includes('out of date')) return 'out of date';
  if (rulings.includes('ambiguous')) return 'ambiguous';
  return 'unsettled';
}

const ORDER: Standing[] = ['wrong twice', 'wrong once', 'out of date', 'unsettled', 'ambiguous'];

/** Steps 3 and 4: the disputed keys a person should see. */
export async function lookAtAll(disputes: readonly Dispute[], tools: Tools): Promise<Found[]> {
  const log = tools.patience.log ?? (() => {});
  const at = folders(tools.dir, tools.way);
  const serious = disputes.filter((d) => d.group !== 'second');
  log(`3. ${serious.length} disputed keys to look at.`);
  const once = await lookPatiently(serious, at.look, tools);
  const lookOf = (from: ReadonlyMap<string, Kept>, id: string) => (from.has(id) && usable(from.get(id)!) ? from.get(id)!.look : null);
  const doubted = serious.filter((d) => lookOf(once, d.case.id)?.ruling !== 'key right');
  log(`4. ${doubted.length} of them doubted, to look at once more.`);
  const twice = await lookPatiently(doubted, at.lookAgain, tools);
  const found = doubted.flatMap((d): Found[] => {
    const looks = [lookOf(once, d.case.id), lookOf(twice, d.case.id)];
    const standing = standingOf(looks);
    const q = d.case.question;
    return standing ? [{ id: d.case.id, level: d.case.level, ...(d.case.year ? { year: d.case.year } : {}), standing, key: ('answerRaw' in q && String(q.answerRaw)) || q.answer, said: d.said, confidence: d.confidence, group: d.group, looks: looks.filter((l): l is Look => !!l) }] : [];
  });
  return found.sort((a, b) => ORDER.indexOf(a.standing) - ORDER.indexOf(b.standing) || b.confidence - a.confidence || a.id.localeCompare(b.id));
}

/** Everything about one level, for its list. */
export async function checkLevel(asked: readonly Asked[], tools: Tools) {
  const { disputes, unsolved, careful } = await solveAll(asked, tools);
  const found = await lookAtAll(disputes, tools);
  const n = (g: Dispute['group']) => disputes.filter((d) => d.group === g).length;
  return { wordings: asked.length, printed: asked.reduce((k, a) => k + a.printed.length, 0), answeredWithCare: careful, unsolved: unsolved.map((a) => a.id), disputes: { answer: n('answer'), fault: n('fault'), second: n('second') }, standings: Object.fromEntries(ORDER.map((s) => [s, found.filter((f) => f.standing === s).length])), printedTwoWays: printedTwoWays(asked), found };
}

export const findingsFile = (dir: string, level: Level) => path.join(dir, `findings-${level.toLowerCase()}.json`);

/** How far a level is: what has been answered, and how fast it goes. */
function status(asked: readonly Asked[], dir: string, way: Way): string {
  const at = folders(dir, way);
  const replies = (folder: string) => (existsSync(path.join(folder, 'replies.jsonl')) ? savedReplies(path.join(folder, 'replies.jsonl')) : new Map<string, ModelReply>());
  const quick = replies(at.quick);
  const careful = replies(at.careful);
  const done = asked.filter((a) => answered(quick, a.id) || answered(careful, a.id));
  const times = [...quick.values(), ...careful.values()].map((r) => Date.parse(r.at)).sort((a, b) => a - b).slice(-200);
  // The middle of the gaps between replies, leaving out the long ones, so that a pause does not count.
  const gaps = times.slice(1).map((t, i) => t - times[i]!).sort((a, b) => a - b);
  const kept = gaps.slice(0, Math.ceil(0.98 * gaps.length));
  const each = kept.reduce((a, g) => a + g, 0) / Math.max(1, kept.length) / 1000;
  const looked = [...savedLooks(at.look).values()].filter(usable).length;
  const twice = asked.filter((a) => answered(careful, a.id)).length;
  return `${done.length} of ${asked.length} wordings answered (${twice} of them with care), ${each.toFixed(1)} seconds each of late: about ${(((asked.length - done.length) * each) / 3600).toFixed(1)} hours for the rest of the first answers. ${looked} disputed keys looked at so far, in all levels.${existsSync(findingsFile(dir, asked[0]?.level ?? 'HS')) ? ' Its list is written.' : ''}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  trial(async () => {
    const value = (name: string) => {
      const i = process.argv.indexOf(`--${name}`);
      return i >= 0 ? process.argv[i + 1] : undefined;
    };
    const way = (value('way') ?? 'wiki') as Tools['way'];
    if (way !== 'wiki' && way !== 'hermes') throw new Error('--way is wiki or hermes.');
    const only = value('level')?.toUpperCase();
    if (only && only !== 'HS' && only !== 'MS') throw new Error('--level is hs or ms.');
    const { asked, left } = toAsk(loadLibrary());
    const levels = (['HS', 'MS'] as const).filter((l) => !only || l === only);
    const log = (line: string) => console.log(`${new Date().toISOString()} ${line}`);
    if (process.argv.includes('--status')) {
      for (const level of levels) console.log(`${level}: ${status(asked.filter((a) => a.level === level), CHECK_DIR, way)}`);
      return;
    }
    mkdirSync(CHECK_DIR, { recursive: true });
    const tools: Tools = { api: localApi(), ask: way === 'hermes' ? askHermes(path.join(CHECK_DIR, 'hermes')) : askWithLookups(wikipedia(path.join(CHECK_DIR, 'wikipedia.jsonl')), { most: SEARCHES }), way, lists: loadSources(), labs: loadLabs(), dir: CHECK_DIR, patience: { log } };
    log(`${asked.length} wordings of ${asked.reduce((n, a) => n + a.printed.length, 0)} questions; ${left.length} cannot be asked: ${left.map((x) => `${x.id} (${x.why})`).join(', ')}.`);
    for (const level of levels) {
      const result = await checkLevel(asked.filter((a) => a.level === level), tools);
      const file = findingsFile(CHECK_DIR, level);
      const { found: _found, printedTwoWays: two, ...counts } = result;
      writeFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), model: LOCAL_MODEL, way, ...result }, null, 1)}\n`);
      log(`${level} is done: ${JSON.stringify({ ...counts, printedTwoWays: two.length })}. ${file}`);
    }
  });
}

/** A level's list, once it is written. */
export const readFindings = (dir: string, level: Level) => JSON.parse(readFileSync(findingsFile(dir, level), 'utf8')) as Awaited<ReturnType<typeof checkLevel>> & { at: string; model: string; way: Way };
