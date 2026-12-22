import type Anthropic from '@anthropic-ai/sdk';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ask, KeyError, LOCAL_MODEL, modelFamily, run, Spend, type ModelApi, type ModelRequest } from './llm';
import { fits, LOCAL_URL, localApi } from './local';
import { JUDGE_SCHEMA } from './steps/judge';
import { SOLVE_SCHEMA } from './steps/solve';
import { everyModel } from './workspace';

const dir = mkdtempSync(path.join(tmpdir(), 'rebound-local-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const request = (id = 'q1', more: Partial<ModelRequest> = {}): ModelRequest => ({
  id,
  step: 'solve',
  model: LOCAL_MODEL,
  effort: 'high',
  system: 'Answer as a player would.',
  user: 'What gas do plants take in?',
  schema: { type: 'object', additionalProperties: false, required: ['answer'], properties: { answer: { type: 'string' } } },
  maxTokens: 16000,
  ...more,
});

const completion = (content: string, more: { model?: string; finish?: string } = {}) => ({
  model: more.model ?? LOCAL_MODEL,
  choices: [{ message: { content, reasoning_content: 'private' }, finish_reason: more.finish ?? 'stop' }],
  usage: { prompt_tokens: 900, completion_tokens: 250, completion_tokens_details: { reasoning_tokens: 180 } },
});

/** A server that gives these replies in turn (the last one again after that), and remembers what it was sent. */
function server(...replies: Array<{ status?: number; body: unknown } | Error>) {
  const sent: Array<{ url: string; body: any }> = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    sent.push({ url: String(url), body: JSON.parse(String(init.body)) });
    const next = replies[Math.min(sent.length, replies.length) - 1]!;
    if (next instanceof Error) throw next;
    return new Response(JSON.stringify(next.body), { status: next.status ?? 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { api: localApi({ fetch: fetcher, waits: [0, 0] }), sent };
}

describe('the model on this computer', () => {
  it('is sent the instructions, the question, the shape and the effort, and its reply reads like any other', async () => {
    const { api, sent } = server({ body: completion('{"answer":"carbon dioxide"}') });
    const reply = await ask(api, request());
    expect(sent[0]!.url).toBe(`${LOCAL_URL}/chat/completions`);
    expect(sent[0]!.body).toEqual({
      model: LOCAL_MODEL,
      messages: [{ role: 'system', content: 'Answer as a player would.' }, { role: 'user', content: 'What gas do plants take in?' }],
      max_tokens: 16000,
      reasoning_effort: 'high',
      response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema: request().schema } },
    });
    expect(reply).toMatchObject({ outcome: 'ok', model: LOCAL_MODEL, json: { answer: 'carbon dioxide' }, cost: 0, usage: { input: 900, output: 250, thinking: 180 } });
    // It is of no family but its own, so it may check what any Claude model wrote.
    expect(modelFamily(LOCAL_MODEL)).toBe(LOCAL_MODEL);
  });

  it('stops the run when the server has another model loaded: its answers would be recorded as this one’s', async () => {
    const { api } = server({ body: completion('{"answer":"carbon dioxide"}', { model: 'some-other-model' }) });
    await expect(ask(api, request())).rejects.toThrow(/has "some-other-model" loaded/);
    await expect(ask(api, request())).rejects.toBeInstanceOf(KeyError);
  });

  it('waits out a busy or loading server, and stops the run when there is none', async () => {
    const busy = server({ status: 503, body: { error: { message: 'loading' } } }, { body: completion('{"answer":"carbon dioxide"}') });
    expect((await ask(busy.api, request())).outcome).toBe('ok');
    expect(busy.sent).toHaveLength(2);
    const none = server(Object.assign(new TypeError('fetch failed'), { cause: new Error('connect ECONNREFUSED') }));
    await expect(ask(none.api, request())).rejects.toThrow(/not answering at .*ECONNREFUSED/);
    expect(none.sent).toHaveLength(3);
  });

  it('counts a reply that ran out of room, or an error, as one lost call', async () => {
    expect(await ask(server({ body: completion('{"answ', { finish: 'length' }) }).api, request())).toMatchObject({ outcome: 'cut-off' });
    const cut = { status: 502, body: { error: { code: 'structured_output_failed', message: 'structured output was incomplete (finish_reason=length)' } } };
    expect(await ask(server(cut).api, request())).toMatchObject({ outcome: 'cut-off' });
    expect(await ask(server({ status: 400, body: { error: { message: 'bad request' } } }).api, request())).toMatchObject({ outcome: 'error', note: expect.stringContaining('400: bad request') });
  });

  it('is asked once more for a reply that broke its JSON shape', async () => {
    const broken = { status: 502, body: { error: { code: 'structured_output_failed', message: 'model did not return valid JSON' } } };
    const { api, sent } = server(broken, { body: completion('{"answer":"carbon dioxide"}') });
    // Its calls are free, so a limit that is used up does not stop them.
    const replies = await run(api, [request()], { dir: path.join(dir, 'broken'), mode: 'live', spend: new Spend(path.join(dir, 'b.jsonl'), 0), expectedOutputTokens: 500 });
    expect(sent).toHaveLength(2);
    expect(replies.get('q1')).toMatchObject({ outcome: 'ok', json: { answer: 'carbon dioxide' } });
  });

  it('checks the shape of a reply itself, since the server only makes sure that it is JSON', async () => {
    const { api, sent } = server({ body: completion('{"reply":"carbon dioxide"}') }, { body: completion('{"answer":"carbon dioxide"}') });
    const replies = await run(api, [request('shape')], { dir: path.join(dir, 'shape'), mode: 'live', spend: new Spend(path.join(dir, 's.jsonl'), 0), expectedOutputTokens: 500 });
    expect(sent).toHaveLength(2);
    expect(replies.get('shape')).toMatchObject({ outcome: 'ok', json: { answer: 'carbon dioxide' } });
    // A judge's reply without its list, or with a relation that is not on offer, is not a judgment.
    const good = { tests: 'x', closest: [{ id: 'a', tests: 'y', compare: 'z', relation: 'related' }] };
    expect(fits(good, JUDGE_SCHEMA)).toBe(true);
    expect(fits({ tests: 'x', closest: [] }, JUDGE_SCHEMA)).toBe(true);
    expect(fits({ tests: 'x' }, JUDGE_SCHEMA)).toBe(false);
    expect(fits({ ...good, closest: [{ ...good.closest[0], relation: 'new' }] }, JUDGE_SCHEMA)).toBe(false);
    const solved = { answer: '4', letter: '', confidence: 5, otherAnswers: [], problems: [], remarks: [], seconds: 3.5, difficulty: 2 };
    expect(fits(solved, SOLVE_SCHEMA)).toBe(true);
    expect(fits({ ...solved, confidence: 'high' }, SOLVE_SCHEMA)).toBe(false);
    expect(fits({ ...solved, confidence: 7 }, SOLVE_SCHEMA)).toBe(false);
  });

  it('has no tools and takes no batches', async () => {
    const { api } = server({ body: completion('{}') });
    expect(await ask(api, request('q2', { code: true, schema: undefined }))).toMatchObject({ outcome: 'error', note: expect.stringContaining('no tools') });
    await expect(api.batchCreate([])).rejects.toThrow(/no batches/);
  });
});

describe('every model behind one door', () => {
  const claude = () => {
    const asked: string[] = [];
    const api: ModelApi = {
      create: async (params) => {
        asked.push(params.model);
        return { content: [{ type: 'text', text: '{"answer":"from Claude"}' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } } as unknown as Anthropic.Message;
      },
      batchCreate: async () => 'batch',
      batchEnded: async () => ({ ended: true, processing: 0 }),
      batchResults: async () => [],
    };
    return { api, asked };
  };

  it('sends each request where its model runs, and sets a service up only when it is needed', async () => {
    const c = claude();
    let connected = 0;
    const api = everyModel(() => ((connected += 1), c.api), () => server({ body: completion('{"answer":"from here"}') }).api);
    expect((await ask(api, request())).json).toEqual({ answer: 'from here' });
    expect(connected).toBe(0);
    expect((await ask(api, request('q2', { model: 'claude-haiku-5-5' }))).json).toEqual({ answer: 'from Claude' });
    await ask(api, request('q3', { model: 'claude-opus-5-6' }));
    expect(connected).toBe(1);
    expect(c.asked).toEqual(['claude-haiku-5-5', 'claude-opus-5-6']);
    expect(await api.batchCreate([])).toBe('batch');
  });
});

describe('a stage’s own money', () => {
  it('counts only that stage’s calls, in the one record of all of them', async () => {
    const file = path.join(dir, 'spend.jsonl');
    const reply = (cost: number) => ({ id: 'a', step: 'solve', model: 'claude-opus-5-6', at: '2026-12-22T00:00:00.000Z', outcome: 'ok' as const, text: '', citations: [], codeRuns: 0, usage: { input: 1, output: 1, thinking: 0, cacheWrite: 0, cacheRead: 0, searches: 0 }, batch: false, cost });
    new Spend(file, 100).record(reply(29.76));
    const stage = new Spend(file, 30, 'stage-c');
    expect(stage.total()).toBe(0);
    expect(stage.room()).toBe(30);
    stage.record(reply(4));
    expect(new Spend(file, 30, 'stage-c').total()).toBe(4);
    expect(new Spend(file, 100).total()).toBeCloseTo(33.76, 10);
    expect(readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l).stage)).toEqual([undefined, 'stage-c']);
    // Money that is all gone stops what costs some, and not a call to the model on this computer.
    expect(() => new Spend(file, 30).check(0.01, 'This call')).toThrow(/is expected to cost/);
    expect(() => new Spend(file, 30).check(0, 'This call')).not.toThrow();
  });
});

describe('a saved reply', () => {
  it('is used again only for the words it was given to', async () => {
    const { api, sent } = server({ body: completion('{"answer":"carbon dioxide"}') });
    const options = { dir: path.join(dir, 'asked'), mode: 'live' as const, spend: new Spend(path.join(dir, 'c.jsonl'), 1), expectedOutputTokens: 500 };
    await run(api, [request()], options);
    await run(api, [request()], options);
    expect(sent).toHaveLength(1);
    // The same id with other words is another question.
    await run(api, [request('q1', { user: 'What gas do plants give off?' })], options);
    expect(sent).toHaveLength(2);
    // The same words to another model are not: the folder says which model was asked.
    await run(api, [request('q1', { user: 'What gas do plants give off?', model: 'claude-opus-5-6' })], options);
    expect(sent).toHaveLength(2);
  });
});
