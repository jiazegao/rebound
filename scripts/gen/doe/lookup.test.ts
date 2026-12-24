import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { LOCAL_MODEL } from '../llm';
import { askWithLookups, passagesOf, wikipedia } from './lookup';

const dir = mkdtempSync(path.join(tmpdir(), 'rebound-lookup-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const TEXT = ['The mantle is a layer inside a planetary body.', '== Structure ==', 'Rocks there are mostly silicates.', `Seismic waves speed up with depth. The mantle of Earth is about 2,900 kilometres thick. ${'It is long studied. '.repeat(60)}`, 'Unrelated words.'].join('\n');
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers });

describe('looking things up on Wikipedia', () => {
  it('shows what a page is about and the passages with the words asked for, cut to size', () => {
    const got = passagesOf(TEXT, 'thickness of Earth mantle kilometres');
    expect(got[0]).toBe('The mantle is a layer inside a planetary body.');
    expect(got.some((p) => p.includes('2,900 kilometres'))).toBe(true);
    expect(got.join()).not.toContain('Structure');
    expect(Math.max(...got.map((p) => p.length))).toBeLessThanOrEqual(702);
  });

  const doc = (index: number, title: string, opening: string, rest: string) => ({ index, title, cirrusdoc: [{ source: { opening_text: opening, text: `${opening} ${rest}` } }] });

  it('gets a search and its pages in one request, in the order found, and does not make a search twice', async () => {
    const asked: string[] = [];
    const get = (async (url: string) => {
      asked.push(url);
      return json({ query: { pages: [doc(2, 'Crust', 'The crust is a shell.', 'It is thin.'), doc(1, "Earth's mantle", 'The mantle is a layer of rock.', `${'Much of it is studied from afar. '.repeat(40)}The mantle has a thickness of 2,900 kilometres. ${'It moves slowly. '.repeat(60)}`)] } });
    }) as unknown as typeof fetch;
    const file = path.join(dir, 'kept.jsonl');
    const pages = await wikipedia(file, get, 0)('mantle thickness site:wikipedia.org');
    expect(pages.map((p) => p.title)).toEqual(["Earth's mantle", 'Crust']);
    expect(pages[0]).toMatchObject({ url: "https://en.wikipedia.org/wiki/Earth's_mantle" });
    expect(pages[0]!.extract).toMatch(/^The mantle is a layer of rock\.\n/);
    expect(pages[0]!.extract).toContain('2,900 kilometres');
    expect(pages[0]!.extract.length).toBeLessThan(2200);
    expect(asked[0]).toContain('gsrsearch=mantle%20thickness');
    expect(asked[0]).not.toContain('site');
    // Kept in the file: a later run does not ask.
    expect(await wikipedia(file, get, 0)('mantle thickness')).toEqual(pages);
    expect(asked).toHaveLength(1);
  });

  it('keeps a distance between requests, and waits longer when it is refused', async () => {
    const at: number[] = [];
    const get = (async () => {
      at.push(Date.now());
      return at.length === 2 ? json({}, 429, { 'retry-after': '0.12' }) : json({ query: { pages: [] } });
    }) as unknown as typeof fetch;
    const search = wikipedia(path.join(dir, 'busy.jsonl'), get, 60);
    expect(await search('mantle')).toEqual([]);
    expect(await search('crust')).toEqual([]);
    expect(at).toHaveLength(3);
    expect(at[1]! - at[0]!).toBeGreaterThanOrEqual(55);
    expect(at[2]! - at[1]!).toBeGreaterThanOrEqual(115);
  });

  it('gives up on a search after five refusals', async () => {
    let n = 0;
    const get = (async () => (++n, json({}, 429))) as unknown as typeof fetch;
    await expect(wikipedia(path.join(dir, 'never.jsonl'), get, 0)('mantle')).rejects.toThrow(/did not answer \(429\)/);
    expect(n).toBe(5);
  });
});

describe('the model with the lookup', () => {
  const call = (query: string, id = 'c1') => ({ model: LOCAL_MODEL, choices: [{ finish_reason: 'tool_calls', message: { content: '', tool_calls: [{ id, function: { name: 'look_up', arguments: JSON.stringify({ query }) } }] } }] });
  const says = (content: string, model = LOCAL_MODEL) => ({ model, choices: [{ finish_reason: 'stop', message: { content } }] });
  const server = (...replies: unknown[]) => {
    const sent: any[] = [];
    return { sent, get: (async (_url: string, init: RequestInit) => { sent.push(JSON.parse(String(init.body))); return json(replies[Math.min(sent.length, replies.length) - 1]); }) as unknown as typeof fetch };
  };
  const search = async () => [{ url: 'https://en.wikipedia.org/wiki/Mantle', title: 'Mantle', extract: 'About 2,900 km thick.' }];

  it('gives it the passages, and keeps what it asked for and saw', async () => {
    const { sent, get } = server(call('mantle thickness'), says('{"ruling":"key right"}'));
    const told = await askWithLookups(search, { get })('Rule.', 'Question');
    expect(told).toMatchObject({ text: '{"ruling":"key right"}', queries: ['mantle thickness'], tools: ['look_up'], pages: [{ title: 'Mantle' }] });
    expect(sent[1].messages.at(-1)).toMatchObject({ role: 'tool', tool_call_id: 'c1' });
    expect(sent[1].messages.at(-1).content).toContain('2,900 km');
  });

  it('takes the tool away once the searches are used up', async () => {
    const { sent, get } = server(call('a'), call('b'), says('{"ruling":"cannot tell"}'));
    const told = await askWithLookups(search, { get, most: 2 })('Rule.', 'Question');
    expect(told.queries).toEqual(['a', 'b']);
    expect(sent.map((s) => !!s.tools)).toEqual([true, true, false]);
  });

  it('says so when another model is loaded or the server fails', async () => {
    expect((await askWithLookups(search, { get: server(says('x', 'other')).get })('s', 'u')).error).toMatch(/"other" is loaded/);
    expect((await askWithLookups(search, { get: (async () => { throw new Error('refused'); }) as unknown as typeof fetch })('s', 'u')).error).toBe('refused');
  });
});
