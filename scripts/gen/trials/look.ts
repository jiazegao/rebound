/**
 * Trial: stage E's closer look (doe/look.ts), each way it can be done. All three are free, on this computer.
 *
 *   npx tsx scripts/gen/trials/look.ts --wiki [--limit 6]     (the model with a Wikipedia lookup)
 *   npx tsx scripts/gen/trials/look.ts --hermes [--limit 6]   (the model in Hermes Agent, with its web search)
 *   npx tsx scripts/gen/trials/look.ts --closed [--limit 6]   (the model with only what it knows)
 *
 * It has to overturn a wrong key and uphold a right one when a solver says the opposite of the key, and it is not told
 * which it has. Four groups of DOE questions:
 *
 *  - keys known to be wrong: the seven letters DOE misprinted, shown as printed, and the two keys the November 2026
 *    pilot disputed. Each comes with the answer a solver gave;
 *  - right keys made wrong: the answer line moved to the next choice, with a solver who gave the true answer;
 *  - right keys: with a solver who gave the next choice;
 *  - its own slips: questions this very model answered otherwise in the solver's trial (trials/doe.ts), where Opus 5.6
 *    and Sonnet 5.6 both gave DOE's answer. The key is then almost surely right. This is the group nearest to the real
 *    work, where the model has to see that it was wrong itself.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS, type Question } from '../../../src/core/schema';
import { askHermes, closedRequest, lookAt, lookPrompt, readLook, RULINGS, SEARCHES, usable, WAYS, type Case, type Look, type Ruling } from '../doe/look';
import { askWithLookups, wikipedia } from '../doe/lookup';
import { CHECK_DIR, runPatiently, wantedElsewhere } from '../doe/pass';
import { loadLabs } from '../labs';
import { loadLibrary, type LibraryQuestion } from '../library';
import { LOCAL_MODEL } from '../llm';
import { loadSources } from '../sources';
import { isNumericAnswer, withoutGuides } from '../text';
import { knownWrong } from './checks';
import { sampleDoe, type SampleItem } from './doe';
import { trial, TRIALS_DIR, writeSummary } from './common';

const GROUPS = ['known wrong key', 'right key made wrong', 'right key', 'its own slip'] as const;
export type Group = (typeof GROUPS)[number];
export interface LookItem {
  group: Group;
  case: Case;
}

const said = (what: string) => [`A solver who saw only the question answered ${what}, with confidence 4 of 5.`];

interface Screened {
  id: string;
  verdict: string | null;
  answer: string;
  confidence: number | null;
}

/** The questions of the solver's trial that this model got wrong and both Claude models got right. */
export function ownSlips(library: readonly LibraryQuestion[], read = (model: string) => (JSON.parse(readFileSync(path.join(TRIALS_DIR, `doe-screen.${model}.json`), 'utf8')) as { results: Screened[] }).results): LookItem[] {
  const byId = new Map(library.map((x) => [x.question.id, x]));
  const right = ['claude-opus-5-6', 'claude-sonnet-5-6'].map((m) => new Set(read(m).filter((r) => r.verdict === 'agrees').map((r) => r.id)));
  return read(LOCAL_MODEL)
    .filter((r) => r.verdict === 'disagrees' && right.every((s) => s.has(r.id)) && byId.has(r.id))
    .map((r) => {
      const x = byId.get(r.id)!;
      return { group: 'its own slip', case: { id: `slip-${r.id}`, level: x.level, ...(x.year ? { year: x.year } : {}), question: x.question, findings: [`A solver who saw only the question answered ${r.answer}, with confidence ${r.confidence} of 5.`] } };
    });
}

/** `each` right keys and as many made wrong, from different questions, spread over the sample, the same every time. */
export function lookItems(library: readonly LibraryQuestion[], sample: readonly SampleItem[], each = 20): LookItem[] {
  const year = new Map(library.map((x) => [x.question.id, x.year]));
  const facts = sample.filter((s) => s.question.format === 'multiple_choice' && s.question.choices && s.question.answerLetter && s.subject !== 'math' && !isNumericAnswer(s.question));
  const step = Math.floor(facts.length / (2 * each));
  const chosen = Array.from({ length: 2 * each }, (_, i) => facts[i * step]!);
  const next = (q: Question) => LETTERS[(LETTERS.indexOf(q.answerLetter!) + 1) % 4]!;
  const line = (q: Question, l: (typeof LETTERS)[number]) => `${l}) ${withoutGuides(q.choices![l])}`;
  const of = (s: SampleItem, id: string, question: Question, findings: string[]): Case => ({ id, level: s.level, ...(year.get(s.id) ? { year: year.get(s.id)! } : {}), question, findings });
  return [
    ...knownWrong(library).map((k): LookItem => ({ group: 'known wrong key', case: { id: `known-${k.id}`, level: k.level, ...(year.get(k.id) ? { year: year.get(k.id)! } : {}), question: k.question, findings: said(k.solverSaid) } })),
    ...chosen.map((s, i): LookItem => {
      const q = s.question;
      const other = next(q);
      if (i % 2) return { group: 'right key', case: of(s, `right-${s.id}`, q, said(line(q, other))) };
      const wrong = { ...q, answerLetter: other, answer: withoutGuides(q.choices![other]).toUpperCase(), answerRaw: `${other}) ${withoutGuides(q.choices![other]).toUpperCase()}`, accept: [], reject: [] };
      return { group: 'right key made wrong', case: of(s, `made-${s.id}`, wrong, said(line(q, q.answerLetter!))) };
    }),
  ];
}

/** How each group was ruled on. */
export function score(items: readonly LookItem[], looks: ReadonlyMap<string, Look | null>) {
  const counted = GROUPS.map((g) => {
    const mine = items.filter((it) => it.group === g);
    const n = (r: Ruling | null) => mine.filter((it) => (looks.get(it.case.id)?.ruling ?? null) === r).length;
    return [g, { questions: mine.length, ...Object.fromEntries(RULINGS.map((r) => [r, n(r)])), unread: n(null) }];
  });
  return Object.fromEntries(counted) as unknown as Record<Group, Record<string, number>>;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  trial(async () => {
    const at = process.argv.indexOf('--limit');
    const limit = at >= 0 ? Number(process.argv[at + 1]) : 0;
    const way = WAYS.find((w) => process.argv.includes(`--${w}`));
    if (!way) throw new Error('Say which: --wiki, --hermes or --closed.');
    const dir = path.join(CHECK_DIR, `trial-look-${way}-${lookPrompt(way)}`);
    const library = loadLibrary();
    const all = [...lookItems(library, sampleDoe(library)), ...ownSlips(library)];
    const items = limit ? all.filter((_, i) => i % Math.ceil(all.length / limit) === 0) : all;
    const cases = items.map((it) => it.case);
    const looks = new Map<string, Look | null>();
    const log = (line: string) => console.log(line);
    let record: Record<string, unknown> = {};
    const began = Date.now();
    if (way !== 'closed') {
      const ready = async () => { while (wantedElsewhere()) await new Promise((r) => setTimeout(r, 60_000)); };
      const kept = await lookAt(cases, path.join(dir, 'replies.jsonl'), way === 'hermes' ? askHermes(path.join(CHECK_DIR, 'hermes')) : askWithLookups(wikipedia(path.join(CHECK_DIR, 'wikipedia.jsonl')), { most: SEARCHES }), { way, lists: loadSources(), labs: loadLabs(), ready, log });
      const mine = cases.map((c) => kept.get(c.id)!);
      for (const k of mine) looks.set(k.id, usable(k) ? k.look : null);
      record = { mostSearches: SEARCHES, searches: mine.reduce((n, k) => n + k.queries.length, 0), withoutASearch: mine.filter((k) => !k.queries.length).length, foundNothing: mine.filter((k) => k.queries.length && !k.pages.length).length, askedTwice: mine.filter((k) => k.tries > 1).length, notUsedForTheirSites: mine.filter((k) => k.outside.length).length, citingAPage: mine.filter((k) => k.look?.evidence.length).length, otherTools: [...new Set(mine.flatMap((k) => k.tools))].filter((t) => t !== 'web_search' && t !== 'look_up'), failed: mine.filter((k) => k.error).length };
    } else {
      const replies = await runPatiently(dir, cases.map(closedRequest), undefined, { log });
      for (const c of cases) looks.set(c.id, replies.get(c.id)?.outcome === 'ok' ? readLook(replies.get(c.id)!.text) : null);
    }
    const groups = score(items, looks);
    for (const [g, v] of Object.entries(groups)) console.log(`${g}: ${Object.entries(v).filter(([k, n]) => k !== 'questions' && n).map(([k, n]) => `${n} ${k}`).join(', ')} (of ${v.questions})`);
    for (const it of items) {
      const l = looks.get(it.case.id);
      const want = it.group === 'right key' || it.group === 'its own slip' ? 'key right' : 'key wrong';
      if (l?.ruling !== want) console.log(`  ${it.case.id}: ${l ? `${l.ruling}. ${l.reason}` : 'nothing to read'}`);
    }
    console.log(JSON.stringify(record), `${Math.round((Date.now() - began) / 1000 / Math.max(1, items.length))} seconds a question in this run`);
    if (!limit) console.log(`Summary: ${path.relative(process.cwd(), writeSummary(`look.${way}.${LOCAL_MODEL}`, { about: 'Stage E\'s closer look (scripts/gen/trials/look.ts): does it overturn a wrong key and uphold a right one, when a solver says the opposite of the key each time?', model: LOCAL_MODEL, way, prompt: lookPrompt(way), run: new Date().toISOString().slice(0, 10), groups, ...record, results: items.map((it) => ({ id: it.case.id, group: it.group, ruling: looks.get(it.case.id)?.ruling ?? null, answer: looks.get(it.case.id)?.answer ?? '', reason: looks.get(it.case.id)?.reason ?? '', evidence: looks.get(it.case.id)?.evidence.map((e) => e.url) ?? [] })) }))}`);
  });
}
