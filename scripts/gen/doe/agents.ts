/**
 * Stage E: a second opinion on the doubted keys, from Claude agents that start with a clean slate.
 *
 *   npx tsx scripts/gen/doe/agents.ts --make once-hs --level hs --standing "wrong once" [--also "<id>; <id>=<answer>"] [--batches 4]
 *   npx tsx scripts/gen/doe/agents.ts --read once-hs [--show "key wrong"]
 *
 * In check.ts one model solves the questions and then judges its own quarrel with the keys, so one mistake can run through
 * all of it. Of the first 181 keys it called wrong twice, Claude Opus 5.6 called 116 wrong. So what it doubts goes to Opus
 * before a person reads it: as subagents of Claude Code, which cost nothing on the API.
 *
 * `--make` cuts the keys into batches by subject, in a folder beside the replies (CHECK_DIR). `--also` adds keys by name: any
 * on the lists, or one that somebody else disputes, with the answer they gave. A batch is two files, the questions alone and
 * then the keys, with a picture of each question as DOE printed it (pictures.ts). The brief (brief.md) has an agent answer
 * every question and write its answers down before it opens the keys. Give each batch to one agent, with the words `--make`
 * prints, and run no more than five at a time: a batch of twelve takes about 120,000 tokens and four minutes.
 *
 * Every batch also holds one key whose standing is known: one that was disputed and then upheld, or a letter DOE is known to
 * have misprinted. The agent is not told, so these show whether a batch can be trusted.
 *
 * `--read` checks that each batch is whole and kept to the brief, and writes rulings.json. list.ts makes the page a person reads.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOE_ERRATA } from '../../../src/core/importers/doeErrata';
import { DOE_KEY_CORRECTIONS } from '../../../src/core/importers/doeKeys';
import type { Level, Question } from '../../../src/core/schema';
import { loadLibrary, type LibraryQuestion } from '../library';
import { savedReplies } from '../llm';
import { loadSources, sourceStatus, type SourceLists } from '../sources';
import { asRead, LEVEL_NAME } from '../steps/show';
import { readSolution } from '../steps/solve';
import { plain } from '../text';
import { seeded, seedOf, shuffled, trial } from '../trials/common';
import { folders, readFindings, type Found, type Standing } from './check';
import { RULINGS, savedLooks, usable, type Ruling } from './look';
import { CHECK_DIR } from './pass';
import { picture } from './pictures';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** A key to judge, and what the model on this computer answered instead. */
export interface Doubt {
  id: string;
  said: string;
}

/** What a folder of batches asks about. */
export interface Plan {
  made: string;
  /** The doubted keys, each question once. */
  real: string[];
  /** The same question with the same key, printed in another place: that place, and the one that was judged. */
  twins: Record<string, string>;
  /** Keys whose standing is known, put among the others. */
  controls: string[];
  /** Those of them that DOE is known to have misprinted. */
  misprints?: string[];
}

/** One agent's ruling on one key, as brief.md asks for it. */
export interface AgentRuling {
  id: string;
  ruling: Ruling;
  /** The answer it holds to be right. */
  right: string;
  confidence: number;
  reason: string;
  /** The best case for DOE's answer. */
  forDoe?: string;
  sources?: Array<{ url: string; says: string }>;
  how?: string;
  /** "same", or how the picture differs from our text. */
  print?: string;
}

/** The same as it is kept: with its batch, what it was about, and the agent's own answer from before it saw the key. */
export interface KeptRuling extends AgentRuling {
  batch: string;
  control: boolean;
  key: string;
  rival: string;
  blind: { answer: string; confidence: number; note?: string } | null;
}

const PRINTED = new Map(DOE_KEY_CORRECTIONS.map((c) => [c.id, c.printed]));

/** The answer line as DOE printed it, also where Rebound has corrected it since. */
export const printedKey = (q: Question): string => PRINTED.get(q.id) ?? (q.answerRaw || (q.answerLetter ? `${q.answerLetter}) ${q.answer}` : q.answer));

const sameWords = (q: Question) => `${plain(q.stem)}|${plain(printedKey(q))}`;

/** Keys named one by one: "id; id=the answer somebody gives instead". */
export const named = (text: string): Array<{ id: string; said?: string }> =>
  text.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const at = s.indexOf('=');
    return at < 0 ? { id: s } : { id: s.slice(0, at).trim(), said: s.slice(at + 1).trim() };
  });

/**
 * The doubted keys to ask about: those of some standings, and any others by name. Each question is asked once, and one that
 * agents have ruled on (`done`) not again: `twins` says whose ruling it shares.
 */
export function choose(found: readonly Found[], library: ReadonlyMap<string, LibraryQuestion>, { standings, also = [], done = [] }: { standings: readonly Standing[]; also?: ReadonlyArray<{ id: string; said?: string }>; done?: readonly string[] }): { real: Doubt[]; twins: Record<string, string> } {
  const doubted = new Map(found.map((f) => [f.id, f]));
  const stray = also.filter((a) => !library.has(a.id) || (!doubted.has(a.id) && !a.said));
  if (stray.length) throw new Error(`Not among the doubted keys, so say what is answered instead (id=answer): ${stray.map((a) => a.id).join(', ')}.`);
  const byName = new Map(also.map((a) => [a.id, a.said]));
  const settled = new Set([...done, ...DOE_KEY_CORRECTIONS.map((c) => c.id)]);
  const first = new Map(done.flatMap((id) => (library.has(id) ? [[sameWords(library.get(id)!.question), id] as const] : [])));
  const real: Doubt[] = [];
  const twins: Record<string, string> = {};
  const wanted = [...found.filter((f) => standings.includes(f.standing) || byName.has(f.id)).map((f) => ({ id: f.id, said: byName.get(f.id) ?? f.said })), ...also.flatMap((a) => (doubted.has(a.id) ? [] : [{ id: a.id, said: a.said! }]))];
  for (const d of wanted) {
    if (settled.has(d.id) || !library.has(d.id)) continue;
    const words = sameWords(library.get(d.id)!.question);
    if (first.has(words)) twins[d.id] = first.get(words)!;
    else {
      first.set(words, d.id);
      real.push(d);
    }
  }
  return { real, twins };
}

/** Near-equal batches, with one subject after another, so that an agent stays with what it is thinking about. */
export function cut(real: readonly Doubt[], batches: number, subjectOf: (id: string) => string): Doubt[][] {
  const sorted = [...real].sort((a, b) => subjectOf(a.id).localeCompare(subjectOf(b.id)) || a.id.localeCompare(b.id));
  const out: Doubt[][] = [];
  for (let i = 0, at = 0; i < batches && at < sorted.length; i++) {
    const size = Math.ceil((sorted.length - at) / (batches - i));
    out.push(sorted.slice(at, at + size));
    at += size;
  }
  return out;
}

/** Put one key of known standing into each batch: an upheld one near its subject, and in every second batch a misprint while there are any. */
export function withControls(batches: readonly Doubt[][], upheld: readonly Doubt[], misprints: readonly Doubt[], subjectOf: (id: string) => string, random: () => number): { batches: Doubt[][]; controls: string[]; misprints: string[] } {
  const right = shuffled(upheld, random);
  const wrong = [...misprints];
  const used: string[] = [];
  const known = new Set(misprints.map((m) => m.id));
  const full = batches.map((batch, i) => {
    const subject = subjectOf(batch[Math.floor(batch.length / 2)]!.id);
    const near = right.findIndex((d) => subjectOf(d.id) === subject);
    const control = (i % 2 ? wrong.shift() : undefined) ?? right.splice(Math.max(0, near), 1)[0];
    if (control) used.push(control.id);
    return shuffled(control ? [...batch, control] : batch, random);
  });
  return { batches: full, controls: used, misprints: used.filter((id) => known.has(id)) };
}

/** The keys agents have ruled on so far, in every folder of batches, with those printed twice. */
export function passes(dir = CHECK_DIR): Array<{ name: string; plan: Plan; rulings: KeptRuling[] }> {
  if (!existsSync(dir)) return [];
  const read = <T>(...file: string[]) => JSON.parse(readFileSync(path.join(dir, ...file), 'utf8')) as T;
  return readdirSync(dir)
    .filter((name) => existsSync(path.join(dir, name, 'plan.json')) && existsSync(path.join(dir, name, 'rulings.json')))
    .map((name) => ({ name, plan: read<Plan>(name, 'plan.json'), rulings: read<KeptRuling[]>(name, 'rulings.json') }));
}

/** Read an agent's rulings: one JSON object a line, one line for each key it was given, with nothing cited from a site that is not allowed. */
export function readRulings(text: string, asked: readonly string[], lists: SourceLists): { rulings: AgentRuling[]; trouble: string[] } {
  const trouble: string[] = [];
  const got = new Map<string, AgentRuling>();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let r: AgentRuling;
    try {
      r = JSON.parse(line) as AgentRuling;
    } catch {
      trouble.push(`a line is not JSON: ${line.slice(0, 80)}`);
      continue;
    }
    if (!asked.includes(r.id)) trouble.push(`${r.id} was not asked about`);
    else if (got.has(r.id)) trouble.push(`${r.id} is ruled on twice`);
    if (!(RULINGS as readonly string[]).includes(r.ruling)) trouble.push(`${r.id}: "${r.ruling}" is no ruling`);
    for (const s of r.sources ?? []) if (sourceStatus(s.url, lists).status !== 'allowed') trouble.push(`${r.id} cites ${s.url}`);
    if (r.print && !/^same\b/i.test(r.print)) trouble.push(`${r.id} is printed otherwise: ${r.print}`);
    got.set(r.id, r);
  }
  for (const id of asked) if (!got.has(id)) trouble.push(`${id} has no ruling`);
  return { rulings: asked.flatMap((id) => got.get(id) ?? []), trouble };
}

export const count = (rulings: readonly AgentRuling[]): string => RULINGS.map((r) => [r, rulings.filter((x) => x.ruling === r).length] as const).filter(([, n]) => n).map(([r, n]) => `${n} ${r}`).join(', ') || 'none';

/** What to tell an agent. The rest is in the brief. */
const wordsFor = (level: Level, n: string, folder: string) => `You are checking batch ${n} of DOE's ${LEVEL_NAME[level]} National Science Bowl answer keys.

Your full instructions are in this file. Read it first and follow it exactly, in order:
${folder}/brief.md

Your batch number is ${n}, so NN is ${n} everywhere in it (batch-${n}-questions.json, blind-${n}.json, batch-${n}-keys.json, rulings-${n}.jsonl), all in ${folder}/.

The most important rule: answer every question yourself from batch-${n}-questions.json and write blind-${n}.json before you open batch-${n}-keys.json.

If the WebSearch tool is not loaded yet, load it with ToolSearch, query "select:WebSearch". Always pass it the allowed_domains list from the brief.

End with the short report the brief asks for.`;

const slashes = (p: string) => p.replace(/\\/g, '/');

/** Keys the solver disputed with care and the closer look then upheld: right, as far as anyone knows. */
function upheldKeys(level: Level, library: ReadonlyMap<string, LibraryQuestion>, but: ReadonlySet<string>): Doubt[] {
  const at = folders(CHECK_DIR, 'wiki');
  const solved = savedReplies(path.join(at.careful, 'replies.jsonl'));
  return [...savedLooks(at.look).values()].flatMap((k) => {
    const x = library.get(k.id);
    const solution = solved.get(k.id) ? readSolution(solved.get(k.id)!) : null;
    if (!x || x.level !== level || x.question.flags?.length || but.has(k.id) || !usable(k) || k.look!.ruling !== 'key right' || !solution || solution.confidence < 4) return [];
    return [{ id: k.id, said: x.question.format === 'multiple_choice' ? `${solution.letter}) ${solution.answer}` : solution.answer }];
  });
}

async function make(name: string, level: Level, standings: Standing[], also: ReturnType<typeof named>, batches: number): Promise<void> {
  const folder = path.join(CHECK_DIR, name);
  if (existsSync(path.join(folder, 'plan.json'))) throw new Error(`${name} is there already. Choose another name.`);
  const library = new Map(loadLibrary().map((x) => [x.question.id, x]));
  const before = passes();
  const done = new Set(before.flatMap((p) => p.rulings.map((r) => r.id)));
  const { real, twins } = choose(readFindings(CHECK_DIR, level).found, library, { standings, also, done: [...done] });
  if (!real.length) throw new Error('No key is left to ask about.');
  const subjectOf = (id: string) => library.get(id)!.question.subject;
  const random = seeded(seedOf(name));
  const misprints = shuffled(DOE_ERRATA.filter((e) => e.id.startsWith(`doe-${level.toLowerCase()}-`) && library.has(e.id) && !done.has(e.id)), random).map((e) => ({ id: e.id, said: `${e.answerLetter}) ${library.get(e.id)!.question.choices![e.answerLetter]}` }));
  const cutUp = cut(real, batches, subjectOf);
  const whole = withControls(cutUp, upheldKeys(level, library, new Set([...done, ...real.map((d) => d.id)])), misprints, subjectOf, random);
  mkdirSync(folder, { recursive: true });
  const problems = await picture(whole.batches.flat().map((d) => library.get(d.id)!.question), path.join(folder, 'pictures'));
  whole.batches.forEach((batch, i) => {
    const n = String(i + 1).padStart(2, '0');
    const about = (d: Doubt) => ({ id: d.id, level: LEVEL_NAME[library.get(d.id)!.level], ...(library.get(d.id)!.year ? { published: library.get(d.id)!.year } : {}) });
    const write = (what: string, items: unknown[]) => writeFileSync(path.join(folder, `batch-${n}-${what}.json`), `${JSON.stringify(items, null, 1)}\n`);
    write('questions', batch.map((d) => ({ ...about(d), question: asRead(library.get(d.id)!.question) })));
    write('keys', batch.map((d) => ({ ...about(d), questionWithDoeKey: `${asRead(library.get(d.id)!.question)}\nANSWER: ${printedKey(library.get(d.id)!.question)}`, anotherSolverAnswered: d.said, picture: slashes(path.join(folder, 'pictures', `${d.id}.png`)) })));
  });
  const brief = readFileSync(path.join(HERE, 'brief.md'), 'utf8').replaceAll('{{level}}', LEVEL_NAME[level]).replaceAll('{{folder}}', slashes(folder)).replaceAll('{{example}}', `doe-${level.toLowerCase()}-…`).replaceAll('{{sites}}', loadSources().allowed.flatMap((g) => g.domains).join(', '));
  writeFileSync(path.join(folder, 'brief.md'), brief);
  writeFileSync(path.join(folder, 'plan.json'), `${JSON.stringify({ made: new Date().toISOString(), real: real.map((d) => d.id), twins, controls: whole.controls, misprints: whole.misprints } satisfies Plan, null, 1)}\n`);
  console.log(`${real.length} questions in ${whole.batches.length} batches (${whole.batches.map((b) => b.length).join(', ')} with their controls), ${Object.keys(twins).length} printed twice. ${slashes(folder)}`);
  for (const p of problems) console.log(`  ${p.id}: ${p.problem}`);
  console.log(`\nGive each batch to one agent, no more than five at a time, with these words (here for batch 01):\n\n${wordsFor(level, '01', slashes(folder))}`);
}

function read(name: string, show?: string): void {
  const folder = path.join(CHECK_DIR, name);
  const file = (f: string) => path.join(folder, f);
  const plan = JSON.parse(readFileSync(file('plan.json'), 'utf8')) as Plan;
  const library = new Map(loadLibrary().map((x) => [x.question.id, x.question]));
  const lists = loadSources();
  const all: KeptRuling[] = [];
  for (const keys of readdirSync(folder).filter((f) => /^batch-\d+-keys\.json$/.test(f)).sort()) {
    const n = /\d+/.exec(keys)![0];
    const asked = JSON.parse(readFileSync(file(keys), 'utf8')) as Array<{ id: string; anotherSolverAnswered: string }>;
    if (!existsSync(file(`rulings-${n}.jsonl`))) {
      console.log(`batch ${n}: no rulings yet`);
      continue;
    }
    const { rulings, trouble } = readRulings(readFileSync(file(`rulings-${n}.jsonl`), 'utf8'), asked.map((a) => a.id), lists);
    const blind = existsSync(file(`blind-${n}.json`)) ? (JSON.parse(readFileSync(file(`blind-${n}.json`), 'utf8')) as Array<{ id: string; answer: string; confidence: number; note?: string }>) : [];
    if (!blind.length) trouble.push('it wrote down no answers of its own');
    else if (statSync(file(`blind-${n}.json`)).mtimeMs > statSync(file(`rulings-${n}.jsonl`)).birthtimeMs + 1000) trouble.push('its own answers were changed after its first ruling');
    for (const r of rulings) {
      const own = blind.find((b) => b.id === r.id);
      all.push({ ...r, batch: n, control: plan.controls.includes(r.id), key: printedKey(library.get(r.id)!), rival: asked.find((a) => a.id === r.id)!.anotherSolverAnswered, blind: own ? { answer: own.answer, confidence: own.confidence, ...(own.note ? { note: own.note } : {}) } : null });
    }
    console.log(`batch ${n}: ${rulings.length} of ${asked.length}: ${count(rulings)}${trouble.length ? `\n  ${trouble.join('\n  ')}` : ''}`);
  }
  writeFileSync(file('rulings.json'), `${JSON.stringify(all, null, 1)}\n`);
  const known = (wrong: boolean) => all.filter((r) => r.control && !!plan.misprints?.includes(r.id) === wrong);
  console.log(`\ndoubted keys: ${count(all.filter((r) => !r.control))}\nkeys upheld before: ${count(known(false))}\nknown misprints: ${count(known(true))}`);
  for (const r of all.filter((x) => x.ruling === show)) {
    console.log(`\n[${r.id}${r.control ? ', a control' : ''}] ${asRead(library.get(r.id)!)}\n  KEY ${r.key} | HELD RIGHT ${r.right} (${r.confidence} of 5) | the local model: ${r.rival} | its own first answer: ${r.blind?.answer} (${r.blind?.confidence})\n  ${r.reason}${r.forDoe ? `\n  For DOE: ${r.forDoe}` : ''}\n  ${r.how ?? ''} ${(r.sources ?? []).map((s) => s.url).join(' ')}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  trial(async () => {
    const value = (name: string) => {
      const i = process.argv.indexOf(`--${name}`);
      return i >= 0 ? process.argv[i + 1] : undefined;
    };
    const made = value('make');
    if (made) {
      const level = value('level')?.toUpperCase();
      if (level !== 'HS' && level !== 'MS') throw new Error('--level is hs or ms.');
      const standings = (value('standing') ?? '').split(',').map((s) => s.trim()).filter(Boolean) as Standing[];
      await make(made, level, standings, named(value('also') ?? ''), Number(value('batches') ?? 4));
      return;
    }
    const folder = value('read');
    if (!folder) throw new Error('Say --make <folder> or --read <folder>.');
    read(folder, value('show'));
  });
}
