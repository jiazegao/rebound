/**
 * Stage E, the closer look: is an answer key that the first pass disputes really wrong?
 *
 * The same model as the first pass, now shown the answer line and what was held against it. There are three ways to go
 * about it, and trials/look.ts measures them on keys whose standing is known:
 *
 *  - **wiki**: it can look things up on Wikipedia (lookup.ts);
 *  - **hermes**: it searches the web through Hermes Agent (hermes-agent.nousresearch.com), when that is installed and set
 *    up with this model. Hermes runs with its web tools and nothing else: no terminal, no files, no memory. What it
 *    reads can then lead it to a wrong ruling at worst;
 *  - **closed**: it has only what it knows.
 *
 * **Which sites.** Only those of data/sources.json. A search engine asked for the words of an official question finds
 * question banks, whose keys are copies of the one in doubt, and sites whose terms keep their text from AI models. So
 * every search through Hermes has to name an allowed site. The record shows what each search returned, and a ruling made
 * after seeing any other site is not used (`outside`). A page it cites counts only if a search did return it.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Level, Question } from '../../../src/core/schema';
import type { LabTable } from '../labs';
import { lastJsonObject, LOCAL_MODEL, type ModelRequest } from '../llm';
import { sourceStatus, type SourceLists } from '../sources';
import { asReadWithAnswer, LEVEL_NAME, promptVersion } from '../steps/show';

export const RULINGS = ['key right', 'key wrong', 'ambiguous', 'out of date', 'cannot tell'] as const;
export type Ruling = (typeof RULINGS)[number];

/** How many searches a look may make. */
export const SEARCHES = 3;

export interface Case {
  id: string;
  level: Level;
  question: Pick<Question, 'kind' | 'subject' | 'format' | 'stem' | 'answer' | 'accept' | 'reject'> & Partial<Pick<Question, 'choices' | 'answerLetter'>>;
  /** The season DOE published it in, when known: a fact may have changed since. */
  year?: number;
  /** What was held against the key, in plain sentences. */
  findings: readonly string[];
}

export interface Look {
  ruling: Ruling;
  /** The answer it holds to be right. */
  answer: string;
  reason: string;
  evidence: Array<{ url: string; says: string }>;
}

const system = (level: Level, web: string) => `You check the answer keys of published National Science Bowl questions, from a buzzer competition in science and mathematics for ${LEVEL_NAME[level]} teams. You are given one question with its answer line, and what an earlier check held against it: usually a solver who saw only the question and answered differently. Decide whether the answer line is right.

How to rule:
- Work the question out for yourself first. Then weigh the answer line against the other answer. Nearly every answer line is right, and solvers are often wrong; but a few answer lines are wrong, and finding those is the purpose of this check.
- ${web}
- For a calculation, work it out twice, by two different routes, and check that the answer line's value fits every condition in the question.
- Then give one ruling:
  - "key right": the answer line is correct.
  - "key wrong": the answer line is incorrect. Give the right answer. A letter that points at the wrong choice counts, and so does a value that does not satisfy the question.
  - "ambiguous": the answer line is correct, but another answer is equally correct as the question is worded. Say which.
  - "out of date": the answer line was correct when the question was published, and is not any more.
  - "cannot tell": you could not settle it. Say this rather than guess: a person looks at these.
- Do not rule against an answer line for its form, for being less specific than you would like, or for a reading no careful player would take.

Explain your ruling briefly. Then end with one JSON object and nothing after it:
{"ruling": "key right" | "key wrong" | "ambiguous" | "out of date" | "cannot tell", "answer": "the answer you hold to be right (for multiple choice, the letter and the text)", "reason": "one or two sentences", "evidence": [{"url": "a page a search returned", "says": "what it says that settles the question"}]}`;

/** The sites named to the model: those most likely to settle a school science fact. Any allowed site is accepted. */
const NAMED = ['wikipedia.org', 'nih.gov', 'nasa.gov', 'noaa.gov', 'usgs.gov', 'nist.gov', 'energy.gov'];

const WITH_WEB = `For a fact, use web_search before you rule, at most ${SEARCHES} times, and rely on what the results say over what you remember. End every query with one of these site filters, and never search without one: ${NAMED.map((d) => `site:${d}`).join(', ')}. Search for the fact itself, in a few plain words, and not for the question's wording. The results are titles and short extracts. If they do not settle the matter, try other words once, and then rule on what you know, saying so. Do not open pages.`;
const WITHOUT = 'For a fact, recall what a standard textbook says, and consider how sure you are of it.';

const WITH_WIKI = `For a fact, use look_up before you rule, at most ${SEARCHES} times, and rely on what the passages say over what you remember. It searches Wikipedia: give it a few plain words that name the thing and the fact, and not the question's wording. If the passages do not settle the matter, try other words, and then rule on what you know, saying so.`;

export const WAYS = ['wiki', 'hermes', 'closed'] as const;
export type Way = (typeof WAYS)[number];
export const lookSystem = (level: Level, way: Way) => system(level, way === 'wiki' ? WITH_WIKI : way === 'hermes' ? WITH_WEB : WITHOUT);
export const lookPrompt = (way: Way) => promptVersion(lookSystem('HS', way));

export const lookUser = (c: Case) => `<question${c.year ? ` published="${c.year}"` : ''}>\n${asReadWithAnswer(c.question)}\n</question>\n\n<held_against_the_answer_line>\n${c.findings.length ? c.findings.map((f) => `- ${f}`).join('\n') : 'Nothing. This is a spot check.'}\n</held_against_the_answer_line>`;

/** The same look without the web, as an ordinary request to the model: what the web adds is measured against it. */
export const closedRequest = (c: Case): ModelRequest => ({ id: c.id, step: 'look', model: LOCAL_MODEL, effort: 'high', system: lookSystem(c.level, 'closed'), user: lookUser(c), maxTokens: 16000 });

/** The ruling at the end of a reply's text, or null when there is none to read. `seen` are the pages the searches returned: no other may be cited. */
export function readLook(text: string, seen: ReadonlySet<string> = new Set()): Look | null {
  const r = lastJsonObject(text) as Record<string, unknown> | undefined;
  if (!r || !(RULINGS as readonly string[]).includes(String(r.ruling))) return null;
  const words = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
  const evidence = (Array.isArray(r.evidence) ? (r.evidence as Array<Record<string, unknown>>) : []).map((e) => ({ url: words(e?.url), says: words(e?.says) })).filter((e) => seen.has(e.url));
  return { ruling: r.ruling as Ruling, answer: words(r.answer), reason: words(r.reason), evidence };
}

/* ------------------------------------------------------------------ */
/* Hermes                                                              */
/* ------------------------------------------------------------------ */

export interface Page {
  url: string;
  title: string;
  extract: string;
}

/** What one run of Hermes said, searched for and saw. */
export interface Told {
  text: string;
  queries: string[];
  pages: Page[];
  /** Every tool it used: anything but a web search is worth knowing about. */
  tools: string[];
  session: string;
  error?: string;
}

/** Read a run's record, one JSON event a line (`--format stream-json`). */
export function readEvents(out: string): Told {
  const told: Told = { text: '', queries: [], pages: [], tools: [], session: '' };
  let ended = false;
  for (const line of out.split('\n')) {
    let e: Record<string, any>;
    try {
      e = JSON.parse(line) as Record<string, any>;
    } catch {
      continue;
    }
    if (e.type === 'tool_use') {
      told.tools.push(String(e.name));
      if (e.name === 'web_search') told.queries.push(String(e.input?.query ?? ''));
    } else if (e.type === 'tool_result' && e.name === 'web_search') {
      const web = ((lastJsonObject(String(e.output)) as any)?.data?.web ?? []) as Array<Record<string, unknown>>;
      for (const p of web) told.pages.push({ url: String(p.url ?? ''), title: String(p.title ?? ''), extract: String(p.description ?? '') });
    } else if (e.type === 'result') {
      ended = true;
      told.text = String(e.text ?? '');
      told.session = String(e.session_id ?? '');
      if (e.exit_code) told.error = String(e.error ?? `exit code ${e.exit_code}`);
    }
  }
  if (!ended) told.error = 'it ended without a result';
  return told;
}

/** Puts instructions and a question to a model that can look things up. */
export type Ask = (system: string, user: string) => Promise<Told>;

/** The variables a child process gets: none that holds a key. Hermes has its own settings, and the model needs no key. */
const withoutKeys = (env: NodeJS.ProcessEnv) => Object.fromEntries(Object.entries(env).filter(([k]) => !/KEY|TOKEN|SECRET|PASSWORD/i.test(k)));

/** Ask Hermes one question, with its web tools and nothing else, in a folder of its own. */
export function askHermes(cwd: string, { command = 'hermes', timeout = 10 * 60_000 } = {}): Ask {
  mkdirSync(cwd, { recursive: true });
  const args = ['chat', '--query-file', '-', '-Q', '--format', 'stream-json', '-t', 'web', '--ignore-rules', '--source', 'tool', '--max-turns', String(SEARCHES + 3), '--reasoning', 'high', '--provider', 'strata-qwen', '-m', LOCAL_MODEL];
  return (system, user) =>
    new Promise((resolve) => {
      const child = spawn(command, args, { cwd, env: withoutKeys(process.env) as NodeJS.ProcessEnv, windowsHide: true });
      let out = '';
      let err = '';
      const late = setTimeout(() => child.kill(), timeout);
      child.stdout.setEncoding('utf8').on('data', (d: string) => (out += d));
      child.stderr.setEncoding('utf8').on('data', (d: string) => (err += d));
      child.on('error', (e) => {
        clearTimeout(late);
        resolve({ text: '', queries: [], pages: [], tools: [], session: '', error: e.message });
      });
      child.on('close', () => {
        clearTimeout(late);
        const told = readEvents(out);
        resolve(told.error ? { ...told, error: `${told.error} ${err.trim().split('\n')[0] ?? ''}`.trim() } : told);
      });
      child.stdin.on('error', () => {});
      child.stdin.end(`${system}\n\n${user}`);
    });
}

/* ------------------------------------------------------------------ */
/* Looking, and keeping what was found                                 */
/* ------------------------------------------------------------------ */

/** A look as it is kept. */
export interface Kept {
  id: string;
  at: string;
  /** The prompt's version, with the words of the question: a look at other words is not used again. */
  asked: string;
  look: Look | null;
  /** The reply, whole. */
  text: string;
  queries: string[];
  pages: Page[];
  /** Pages from sites that are not allowed. The ruling is not used when there are any. */
  outside: string[];
  tools: string[];
  session: string;
  tries: number;
  error?: string;
}

const askedOf = (c: Case, way: Way) => promptVersion(`${lookSystem(c.level, way)}\n${lookUser(c)}`);
export const usable = (k: Kept): boolean => !!k.look && k.outside.length === 0;

export function savedLooks(file: string): Map<string, Kept> {
  const out = new Map<string, Kept>();
  if (existsSync(file)) for (const line of readFileSync(file, 'utf8').split('\n')) if (line.trim()) out.set((JSON.parse(line) as Kept).id, JSON.parse(line) as Kept);
  return out;
}

export interface LookOptions {
  way: Exclude<Way, 'closed'>;
  lists: SourceLists;
  labs: LabTable;
  /** Waits while the computer is wanted for something else. */
  ready?: () => Promise<void>;
  log?: (line: string) => void;
  /** Tries for one question, when a reply cannot be used. */
  tries?: number;
}

/** Look at each case, one at a time. What is on file is not asked again, unless it could not be used. */
export async function lookAt(cases: readonly Case[], file: string, ask: Ask, { way, lists, labs, ready = async () => {}, log = () => {}, tries = 2 }: LookOptions): Promise<Map<string, Kept>> {
  mkdirSync(path.dirname(file), { recursive: true });
  const saved = savedLooks(file);
  const todo = cases.filter((c) => !saved.has(c.id) || saved.get(c.id)!.asked !== askedOf(c, way) || !usable(saved.get(c.id)!));
  if (todo.length < cases.length) log(`${cases.length - todo.length} of ${cases.length} already looked at.`);
  let failures = 0;
  for (const c of todo) {
    let kept: Kept | null = null;
    for (let n = 1; n <= tries && !(kept && usable(kept)); n++) {
      await ready();
      const again = kept?.outside.length ? '\n\nEvery query has to end with one of the site filters. An earlier attempt left it out and could not be used.' : '';
      const told = await ask(lookSystem(c.level, way), `${lookUser(c)}${again}`);
      const outside = [...new Set(told.pages.map((p) => p.url).filter((u) => sourceStatus(u, lists, labs).status !== 'allowed'))];
      kept = { id: c.id, at: new Date().toISOString(), asked: askedOf(c, way), look: readLook(told.text, new Set(told.pages.map((p) => p.url))), text: told.text, queries: told.queries, pages: told.pages, outside, tools: told.tools, session: told.session, tries: n, ...(told.error ? { error: told.error } : {}) };
    }
    appendFileSync(file, `${JSON.stringify(kept)}\n`);
    saved.set(c.id, kept!);
    // One lost question is nothing. Many in a row mean that Hermes, the model or the search is not there.
    failures = kept!.error ? failures + 1 : 0;
    if (failures >= 5) throw new Error(`Stopped after ${failures} failures in a row. The last: ${kept!.error}`);
  }
  return saved;
}
