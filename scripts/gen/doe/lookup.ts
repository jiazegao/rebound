/**
 * Stage E: Wikipedia as a tool for the model on this computer.
 *
 * The model asks for a few words, and gets the passages that match them best from the pages Wikipedia's own search
 * finds. It is made for programs (the MediaWiki API), its text is on the list of allowed sources, and what the model was
 * shown is known to the word. The passages a search came to are kept, so that no search is made twice; the pages
 * themselves are not, since thousands of them would fill a disk with what Wikipedia has anyway.
 *
 * Wikimedia allows a program that gives no contact address ten requests a minute (mediawiki.org, "Wikimedia APIs/Rate
 * limits", read on 23 December 2026). So a search and its pages are one request, and requests keep a distance.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LOCAL_MODEL } from '../llm';
import { LOCAL_URL, LOCAL_URL_VARIABLE } from '../local';
import { contentWords } from '../text';
import type { Ask, Page, Told } from './look';

const API = 'https://en.wikipedia.org/w/api.php';
/** The least time between two requests, in milliseconds: a little under ten a minute. */
const GAP = 6_300;
/** Wikimedia asks every program to say what it is. */
const AGENT = { 'user-agent': 'science-fact-lookup/1.0 (one request at a time)' };

/** Pages looked into for one search, passages shown of each, and the most characters a passage has. */
const PAGES = 3;
const PASSAGES = 2;
const PASSAGE = 700;

const cut = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')} …`);

/** The passages of a page that have the most of some words in them, in the page's order. Its first one says what the page is about, and always comes along. */
export function passagesOf(text: string, query: string): string[] {
  const wanted = new Set(contentWords(query));
  // A list or a table of numbers comes as many short lines: those are read together with the line before, up to the next heading.
  const joined: string[] = [];
  let fresh = true;
  for (const p of text.split(/\n+/).map((line) => line.trim()).filter(Boolean)) {
    const heading = /^=+.*=+$/.test(p);
    if (!heading && !fresh && p.length < 80 && joined.at(-1)!.length < PASSAGE) joined[joined.length - 1] += ` ${p}`;
    else if (!heading) joined.push(p);
    fresh = heading;
  }
  const score = (p: string) => new Set(contentWords(p).filter((w) => wanted.has(w))).size;
  const best = joined
    .map((p, i) => ({ i, n: score(p) }))
    .slice(1)
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, PASSAGES)
    .sort((a, b) => a.i - b.i);
  /** Long paragraphs are shown around the sentence with the most of the words. */
  const around = (p: string) => {
    if (p.length <= PASSAGE) return p;
    const sentences = p.split(/(?<=[.!?])\s+/);
    let at = 0;
    sentences.forEach((s, i) => { if (score(s) > score(sentences[at]!)) at = i; });
    return cut(sentences.slice(Math.max(0, at - 1)).join(' '), PASSAGE);
  };
  return [...(joined[0] ? [cut(joined[0], PASSAGE)] : []), ...best.map((x) => around(joined[x.i]!))];
}

/** Running text as paragraphs of a few sentences: the search index holds a page as one line. */
export function paragraphsOf(text: string): string {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z0-9(])/)) {
    const last = out.at(-1);
    if (last !== undefined && last.length + sentence.length < PASSAGE) out[out.length - 1] = `${last} ${sentence}`;
    else out.push(sentence);
  }
  return out.join('\n');
}

export type Search = (query: string) => Promise<Page[]>;

/** What the search index holds of a page, as far as it is read. */
interface Found {
  index: number;
  title: string;
  cirrusdoc?: Array<{ source?: { opening_text?: string | null; text?: string } }>;
}

/** Wikipedia's search, with the passages each search came to kept in a file. */
export function wikipedia(cache: string, get: typeof fetch = fetch, gap = GAP): Search {
  mkdirSync(path.dirname(cache), { recursive: true });
  const kept = new Map<string, Page[]>();
  if (existsSync(cache)) {
    for (const line of readFileSync(cache, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const { q, pages } = JSON.parse(line) as { q: string; pages: Page[] };
      kept.set(q, pages);
    }
  }
  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  let next = 0;
  const ask = async (words: string): Promise<Found[]> => {
    for (let n = 1; ; n++) {
      await wait(Math.max(0, next - Date.now()));
      next = Date.now() + gap;
      const response = await get(`${API}?action=query&format=json&formatversion=2&generator=search&gsrlimit=${PAGES}&prop=cirrusdoc&cdincludes=${encodeURIComponent('title|text|opening_text')}&gsrsearch=${encodeURIComponent(words)}`, { headers: AGENT, signal: AbortSignal.timeout(30_000) }).catch(() => null);
      if (response?.ok) return ((await response.json()) as { query?: { pages?: Found[] } }).query?.pages ?? [];
      if (n >= 5) throw new Error(`Wikipedia did not answer (${response?.status ?? 'no connection'}).`);
      // It says how long to wait when it is asked too often. The allowance is by the minute, so each refusal waits longer.
      next = Date.now() + Math.max(Number(response?.headers.get('retry-after')) * 1000 || 0, n * gap);
    }
  };
  return async (query) => {
    // A filter for one site is no use here.
    const words = query.replace(/\bsite:\S+/g, ' ').replace(/\s+/g, ' ').trim();
    if (kept.has(words)) return kept.get(words)!;
    const pages = (await ask(words))
      .sort((a, b) => a.index - b.index)
      .flatMap(({ title, cirrusdoc }): Page[] => {
        const { opening_text: opening, text = '' } = cirrusdoc?.[0]?.source ?? {};
        const rest = opening && text.startsWith(opening) ? text.slice(opening.length).trim() : text;
        const whole = [opening ? opening.replace(/\s+/g, ' ') : '', paragraphsOf(rest)].filter(Boolean).join('\n');
        return whole ? [{ url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`, title, extract: passagesOf(whole, words).join('\n') }] : [];
      });
    kept.set(words, pages);
    appendFileSync(cache, `${JSON.stringify({ q: words, pages })}\n`);
    return pages;
  };
}

/* ------------------------------------------------------------------ */
/* The model, with the tool                                            */
/* ------------------------------------------------------------------ */

const TOOL = {
  type: 'function',
  function: {
    name: 'look_up',
    description: 'Search English Wikipedia. Returns passages from the pages that match best.',
    parameters: { type: 'object', additionalProperties: false, required: ['query'], properties: { query: { type: 'string', description: 'A few plain words that name the thing and the fact wanted.' } } },
  },
};

interface Turn {
  model?: string;
  choices?: Array<{ message?: { content?: string | null; tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }> }; finish_reason?: string }>;
  error?: { message?: string } | string;
}

/** Ask the model on this computer, letting it look things up `most` times before it has to answer. */
export function askWithLookups(search: Search, { most = 3, url = process.env[LOCAL_URL_VARIABLE]?.trim() || LOCAL_URL, get = fetch, timeout = 10 * 60_000, effort = 'high' }: { most?: number; url?: string; get?: typeof fetch; timeout?: number; effort?: string } = {}): Ask {
  return async (system, user) => {
    const told: Told = { text: '', queries: [], pages: [], tools: [], session: '' };
    const messages: unknown[] = [{ role: 'system', content: system }, { role: 'user', content: user }];
    try {
      for (let n = 0; ; n++) {
        const more = told.queries.length < most;
        const response = await get(`${url}/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: LOCAL_MODEL, messages, max_tokens: 16_000, reasoning_effort: effort, ...(more ? { tools: [TOOL], tool_choice: 'auto' } : {}) }), signal: AbortSignal.timeout(timeout) });
        const turn = (await response.json().catch(() => null)) as Turn | null;
        if (!response.ok || !turn || turn.error) throw new Error(`The model answered with an error (${response.status}${turn?.error ? `: ${typeof turn.error === 'string' ? turn.error : turn.error.message}` : ''}).`);
        if (turn.model !== LOCAL_MODEL) throw new Error(`"${turn.model}" is loaded, not "${LOCAL_MODEL}".`);
        const message = turn.choices?.[0]?.message;
        const calls = more ? (message?.tool_calls ?? []) : [];
        if (!calls.length) {
          told.text = message?.content ?? '';
          if (turn.choices?.[0]?.finish_reason === 'length') told.error = 'its answer was cut off';
          return told;
        }
        if (n > most + 2) throw new Error('It went on looking things up and did not answer.');
        messages.push({ role: 'assistant', content: message?.content ?? '', tool_calls: calls });
        for (const call of calls) {
          told.tools.push(call.function.name);
          let query = '';
          try {
            query = String((JSON.parse(call.function.arguments) as { query?: unknown }).query ?? '').trim();
          } catch {
            // Said to the model below.
          }
          let result = 'Give a query of a few words.';
          if (query && told.queries.length < most) {
            told.queries.push(query);
            const pages = await search(query);
            told.pages.push(...pages);
            result = pages.length ? pages.map((p) => `## ${p.title}\n${p.url}\n${p.extract}`).join('\n\n') : 'No page matches these words. Try fewer, or others.';
          } else if (query) result = 'No more searches are left. Rule on what you have.';
          messages.push({ role: 'tool', tool_call_id: call.id, content: result });
        }
      }
    } catch (err) {
      return { ...told, error: err instanceof Error ? err.message : String(err) };
    }
  };
}
