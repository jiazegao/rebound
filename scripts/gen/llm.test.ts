import Anthropic from '@anthropic-ai/sdk';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ask, askAll, askBatch, BudgetError, claudeApi, costOf, FALLBACKS, forecast, KeyError, lastJsonObject, modelFamily, needsWorkspace, NO_USAGE, PRICES, refusalsIn, run, savedReplies, Spend, tally, toParams, toReply, type BatchResult, type ModelApi, type ModelRequest } from './llm';

const dir = mkdtempSync(path.join(tmpdir(), 'rebound-llm-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
let files = 0;
const file = (name: string) => path.join(dir, `${++files}-${name}`);

const request = (id: string, more: Partial<ModelRequest> = {}): ModelRequest => ({
  id,
  step: 'solve',
  model: 'claude-sonnet-5-5',
  effort: 'medium',
  system: 'Answer the question as a player would.',
  user: 'What organelle makes most of a cell’s ATP?',
  schema: { type: 'object', additionalProperties: false, required: ['answer'], properties: { answer: { type: 'string' } } },
  maxTokens: 2000,
  ...more,
});

/** An API message, as the service would return it. */
function message(text: string, more: { stop?: Anthropic.Message['stop_reason']; input?: number; output?: number; thinking?: number; cacheRead?: number; cacheWrite?: number; searches?: number; citations?: Array<{ url: string; title: string; cited_text: string }>; category?: string } = {}): Anthropic.Message {
  return {
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    model: 'claude-sonnet-5-5',
    content: [{ type: 'text', text, citations: more.citations ? more.citations.map((c) => ({ type: 'web_search_result_location', encrypted_index: 'x', ...c })) : null }],
    stop_reason: more.stop ?? 'end_turn',
    stop_sequence: null,
    stop_details: more.category ? { type: 'refusal', category: more.category, explanation: 'declined by policy' } : null,
    usage: {
      input_tokens: more.input ?? 1000,
      output_tokens: more.output ?? 500,
      output_tokens_details: { thinking_tokens: more.thinking ?? 300 },
      cache_creation_input_tokens: more.cacheWrite ?? 0,
      cache_read_input_tokens: more.cacheRead ?? 0,
      server_tool_use: more.searches ? { web_search_requests: more.searches, web_fetch_requests: 0 } : null,
    },
  } as unknown as Anthropic.Message;
}

/** A stand-in for the API that answers from a function and remembers what it was sent. */
function fake(answer: (params: Anthropic.MessageCreateParamsNonStreaming, call: number) => Anthropic.Message | Error) {
  const sent: Anthropic.MessageCreateParamsNonStreaming[] = [];
  const batches: Array<Array<{ custom_id: string; params: Anthropic.MessageCreateParamsNonStreaming }>> = [];
  let inFlight = 0;
  let most = 0;
  const api: ModelApi = {
    async create(params) {
      sent.push(params);
      inFlight += 1;
      most = Math.max(most, inFlight);
      await new Promise((r) => setTimeout(r, 2));
      inFlight -= 1;
      const out = answer(params, sent.length);
      if (out instanceof Error) throw out;
      return out;
    },
    async batchCreate(requests) {
      batches.push(requests);
      return `batch_${batches.length}`;
    },
    async batchEnded() {
      return { ended: true, processing: 0 };
    },
    async batchResults(id): Promise<BatchResult[]> {
      const requests = batches[Number(id.split('_')[1]) - 1]!;
      return requests.map((r, i) => {
        const out = answer(r.params, i + 1);
        return out instanceof Error ? { id: r.custom_id, error: out.message } : { id: r.custom_id, message: out };
      });
    },
  };
  return { api, sent, batches, mostInFlight: () => most };
}

describe('what a call costs', () => {
  it('follows the price list: input, output, cache and searches, and half for a batch', () => {
    const usage = { ...NO_USAGE, input: 1000, output: 500 };
    expect(costOf('claude-sonnet-5-5', usage, false)).toBeCloseTo(0.007, 10);
    expect(costOf('claude-sonnet-5-5', usage, true)).toBeCloseTo(0.0035, 10);
    expect(costOf('claude-opus-5-5', usage, false)).toBeCloseTo(0.014, 10);
    expect(costOf('claude-haiku-5-5', usage, false)).toBeCloseTo(0.00035, 10);
    expect(costOf('claude-opus-5-5', { ...NO_USAGE, cacheWrite: 1_000_000, cacheRead: 1_000_000 }, false)).toBeCloseTo(5.2, 10);
    // The search fee is not halved.
    expect(costOf('claude-sonnet-5-5', { ...usage, searches: 2 }, true)).toBeCloseTo(0.0235, 10);
  });

  it('refuses a model with no recorded price, since its spending could not be counted', () => {
    expect(() => costOf('claude-unknown-9', NO_USAGE, false)).toThrow(/No price/);
    expect(() => toParams(request('a', { model: 'claude-unknown-9' }))).toThrow(/No price/);
  });
});

describe('models that are kin', () => {
  it('are one family whatever their number, and another company’s model is a family of its own', () => {
    expect(modelFamily('claude-sonnet-5-6')).toBe(modelFamily('claude-sonnet-5-5'));
    expect(modelFamily('claude-opus-5-6')).toBe('claude-opus');
    expect(modelFamily('claude-opus-5-6')).not.toBe(modelFamily('claude-sonnet-5-6'));
    expect(modelFamily('other-model-6')).toBe('other-model-6');
  });

  it('stand in for one another within a family, at a recorded price', () => {
    for (const [model, other] of Object.entries(FALLBACKS)) {
      expect(modelFamily(other)).toBe(modelFamily(model));
      expect(PRICES[model]).toBeDefined();
      expect(PRICES[other]).toBeDefined();
      // A fallback has none of its own, so a request is never passed on twice.
      expect(FALLBACKS[other]).toBeUndefined();
    }
  });
});

describe('a request', () => {
  it('carries the instructions marked for the cache, the effort and the reply’s shape', () => {
    const p = toParams(request('q-1'));
    expect(p.model).toBe('claude-sonnet-5-5');
    expect(p.max_tokens).toBe(2000);
    expect(p.system).toEqual([{ type: 'text', text: 'Answer the question as a player would.', cache_control: { type: 'ephemeral' } }]);
    expect(p.messages).toEqual([{ role: 'user', content: 'What organelle makes most of a cell’s ATP?' }]);
    expect(p.output_config).toEqual({ effort: 'medium', format: { type: 'json_schema', schema: request('q-1').schema } });
    expect(p.tools).toBeUndefined();
  });

  it('can search allowed sites or run code, but not both, and not search with a JSON reply', () => {
    const search = toParams(request('q-1', { schema: undefined, search: { domains: ['nasa.gov', 'nlr.gov'], maxUses: 2 } }));
    expect(search.tools).toEqual([{ type: 'web_search_20250305', name: 'web_search', allowed_domains: ['nasa.gov', 'nlr.gov'], max_uses: 2 }]);
    expect(search.output_config).toEqual({ effort: 'medium' });
    expect(toParams(request('q-1', { code: true })).tools).toEqual([{ type: 'code_execution_20260120', name: 'code_execution' }]);
    expect(() => toParams(request('q-1', { search: { domains: ['nasa.gov'], maxUses: 1 } }))).toThrow(/one or the other/);
    expect(() => toParams(request('q-1', { schema: undefined, code: true, search: { domains: ['nasa.gov'], maxUses: 1 } }))).toThrow(/one tool/);
  });

  it('needs an id the batch interface accepts', () => {
    expect(() => toParams(request('doe-hs-13-r01-t01'))).not.toThrow();
    expect(() => toParams(request('has space'))).toThrow(/request id/);
    expect(() => toParams(request('x'.repeat(65)))).toThrow(/request id/);
  });
});

describe('a reply', () => {
  it('is parsed as JSON, with its tokens and cost', () => {
    const r = toReply(request('q-1'), message('{"answer":"MITOCHONDRION"}', { input: 200, output: 600, thinking: 450, cacheRead: 800 }), false);
    expect(r.outcome).toBe('ok');
    expect(r.json).toEqual({ answer: 'MITOCHONDRION' });
    expect(r.usage).toEqual({ input: 200, output: 600, thinking: 450, cacheWrite: 0, cacheRead: 800, searches: 0 });
    expect(r.cost).toBeCloseTo((200 * 2 + 600 * 10 + 800 * 0.1) / 1e6, 12);
    expect(r.batch).toBe(false);
  });

  it('says when the model declined, ran out of room or did not return JSON', () => {
    expect(toReply(request('q-1'), message('', { stop: 'refusal', category: 'bio' }), false)).toMatchObject({ outcome: 'refused', note: 'bio: declined by policy' });
    expect(toReply(request('q-1'), message('{"answer":"MITO', { stop: 'max_tokens' }), false)).toMatchObject({ outcome: 'cut-off' });
    expect(toReply(request('q-1'), message('I think it is the mitochondrion.'), false)).toMatchObject({ outcome: 'error', note: 'The reply was not the JSON asked for.' });
    // A refusal still costs what it used.
    expect(toReply(request('q-1'), message('', { stop: 'refusal', category: 'bio' }), false).cost).toBeGreaterThan(0);
  });

  it('is thrown away when the API says it broke the shape asked for, even if it can be read as JSON', () => {
    const r = toReply(request('q-1'), message('{"reply":"MITOCHONDRION"}', { stop: 'schema_enforcement_failed' as Anthropic.Message['stop_reason'] }), false);
    expect(r).toMatchObject({ outcome: 'error', schemaFailed: true });
    expect(r.json).toBeUndefined();
    // It is billed all the same.
    expect(r.cost).toBeGreaterThan(0);
  });

  it('keeps the search tool’s own citations', () => {
    const r = toReply(request('q-1', { schema: undefined, search: { domains: ['nasa.gov'], maxUses: 2 } }), message('The Moon lacks erosion. VERDICT: supported', { searches: 1, citations: [{ url: 'https://science.nasa.gov/moon/lunar-craters/', title: 'Lunar Craters', cited_text: 'Earth’s craters are erased by erosion' }] }), false);
    expect(r.citations).toEqual([{ url: 'https://science.nasa.gov/moon/lunar-craters/', title: 'Lunar Craters', quote: 'Earth’s craters are erased by erosion' }]);
    expect(r.usage.searches).toBe(1);
    expect(r.json).toBeUndefined();
  });

  it('counts how many times the model ran code', () => {
    const ran = message('{"answer":"4"}');
    (ran.content as unknown[]).unshift({ type: 'server_tool_use', id: 'srvtoolu_1', name: 'bash_code_execution', input: {} }, { type: 'server_tool_use', id: 'srvtoolu_2', name: 'web_search', input: {} });
    expect(toReply(request('q-1', { schema: undefined, code: true }), ran, false).codeRuns).toBe(1);
    expect(toReply(request('q-1'), message('{"answer":"4"}'), false).codeRuns).toBe(0);
  });

  it('can end with a JSON object when no schema could be asked for', () => {
    expect(lastJsonObject('I ran the code.\n{"answer":"4/3","consistent":true}')).toEqual({ answer: '4/3', consistent: true });
    expect(lastJsonObject('First {"a":1} then {"b":{"c":2}} done')).toEqual({ b: { c: 2 } });
    expect(lastJsonObject('no object here')).toBeUndefined();
  });
});

describe('live calls', () => {
  it('send a paused tool-using turn back until it finishes, and add up what both parts used', async () => {
    const { api, sent } = fake((_, call) => (call === 1 ? message('', { stop: 'pause_turn', input: 100, output: 50 }) : message('{"answer":"5"}', { input: 300, output: 80 })));
    const r = await ask(api, request('q-1', { code: true }));
    expect(sent).toHaveLength(2);
    expect(sent[1]!.messages).toHaveLength(2);
    expect(r.outcome).toBe('ok');
    expect(r.usage.input).toBe(400);
    expect(r.usage.output).toBe(130);
  });

  it('run a few at a time, save each reply as it comes and record what it cost', async () => {
    const { api, mostInFlight } = fake(() => message('{"answer":"x"}'));
    const spend = new Spend(file('spend.jsonl'), 5);
    const seen: string[] = [];
    const replies = await askAll(api, Array.from({ length: 12 }, (_, i) => request(`q-${i}`)), { spend, concurrency: 3, onReply: (r) => seen.push(r.id) });
    expect(replies.map((r) => r.id)).toEqual(Array.from({ length: 12 }, (_, i) => `q-${i}`));
    expect(seen).toHaveLength(12);
    expect(mostInFlight()).toBeLessThanOrEqual(3);
    expect(spend.total()).toBeCloseTo(12 * 0.007, 10);
    // The record outlives the run.
    expect(new Spend(spend.file, 5).total()).toBeCloseTo(12 * 0.007, 10);
  });

  it('stop sending once the limit is reached', async () => {
    const { api, sent } = fake(() => message('{"answer":"x"}'));
    const spend = new Spend(file('spend.jsonl'), 0.02);
    const replies = await askAll(api, Array.from({ length: 10 }, (_, i) => request(`q-${i}`)), { spend, concurrency: 1 });
    expect(sent).toHaveLength(3);
    expect(replies.filter((r) => r.outcome === 'ok')).toHaveLength(3);
    expect(replies[9]).toMatchObject({ outcome: 'error', note: 'Not sent: the spending limit was reached.', cost: 0 });
  });

  it('carry on past a call that fails, without charging for it', async () => {
    const { api } = fake((_, call) => (call === 2 ? new Error('socket hang up') : message('{"answer":"x"}')));
    const spend = new Spend(file('spend.jsonl'), 5);
    const replies = await askAll(api, [request('a'), request('b'), request('c')], { spend, concurrency: 1 });
    expect(replies.map((r) => r.outcome)).toEqual(['ok', 'error', 'ok']);
    expect(replies[1]!.note).toMatch(/socket hang up/);
    expect(spend.total()).toBeCloseTo(2 * 0.007, 10);
  });
});

describe('a batch', () => {
  const requests = Array.from({ length: 5 }, (_, i) => request(`q-${i}`));

  it('is sent once, at half price, and its id is kept until the results are in', async () => {
    const { api, batches } = fake(() => message('{"answer":"x"}'));
    const spend = new Spend(file('spend.jsonl'), 5);
    const stateFile = file('batch.json');
    const lines: string[] = [];
    const replies = await askBatch(api, requests, { spend, stateFile, expectedOutputTokens: 500, pollMs: 1, log: (l) => lines.push(l) });
    expect(batches).toHaveLength(1);
    expect(batches[0]!.map((r) => r.custom_id)).toEqual(requests.map((r) => r.id));
    expect(replies.every((r) => r.batch && r.outcome === 'ok')).toBe(true);
    expect(spend.total()).toBeCloseTo(5 * 0.0035, 10);
    expect(existsSync(stateFile)).toBe(false);
    expect(lines[0]).toMatch(/^Sent batch batch_1: 5 requests/);
  });

  it('is picked up, not sent again, when a run restarts while it is out', async () => {
    const { api, batches } = fake(() => message('{"answer":"x"}'));
    const stateFile = file('batch.json');
    await api.batchCreate(requests.map((r) => ({ custom_id: r.id, params: toParams(r) })));
    writeFileSync(stateFile, JSON.stringify({ batchId: 'batch_1' }));
    const replies = await askBatch(api, requests, { spend: new Spend(file('spend.jsonl'), 5), stateFile, expectedOutputTokens: 500, pollMs: 1 });
    expect(batches).toHaveLength(1);
    expect(replies).toHaveLength(5);
  });

  it('is not sent when its forecast does not fit under the limit', async () => {
    const { api, batches } = fake(() => message('{"answer":"x"}'));
    const big = Array.from({ length: 1000 }, (_, i) => request(`q-${i}`));
    expect(forecast(big, 500, true)).toBeGreaterThan(2);
    await expect(askBatch(api, big, { spend: new Spend(file('spend.jsonl'), 1), stateFile: file('batch.json'), expectedOutputTokens: 500, pollMs: 1 })).rejects.toThrow(BudgetError);
    expect(batches).toHaveLength(0);
  });

  it('reports a request the batch failed or lost', async () => {
    const { api } = fake((_, call) => (call === 2 ? new Error('The request failed (invalid_request_error): bad schema') : message('{"answer":"x"}')));
    const replies = await askBatch(api, requests, { spend: new Spend(file('spend.jsonl'), 5), stateFile: file('batch.json'), expectedOutputTokens: 500, pollMs: 1 });
    expect(replies.filter((r) => r.outcome === 'error').map((r) => [r.id, r.note])).toEqual([['q-1', 'The request failed (invalid_request_error): bad schema']]);
  });
});

describe('a run', () => {
  it('answers each request once however often it is restarted, and tries failures again', async () => {
    let failing = true;
    const { api, sent } = fake((params) => (failing && String(params.messages[0]!.content).includes('second') ? new Error('timeout') : message('{"answer":"x"}')));
    const runDir = file('run');
    const spend = new Spend(file('spend.jsonl'), 5);
    const requests = [request('a'), request('b', { user: 'the second question' }), request('c')];
    const first = await run(api, requests, { dir: runDir, mode: 'live', spend, expectedOutputTokens: 500, concurrency: 1 });
    expect([...first.values()].map((r) => r.outcome).sort()).toEqual(['error', 'ok', 'ok']);
    expect(sent).toHaveLength(3);
    failing = false;
    const second = await run(api, requests, { dir: runDir, mode: 'live', spend, expectedOutputTokens: 500, concurrency: 1 });
    expect(sent).toHaveLength(4);
    expect([...second.values()].every((r) => r.outcome === 'ok')).toBe(true);
    await run(api, requests, { dir: runDir, mode: 'live', spend, expectedOutputTokens: 500 });
    expect(sent).toHaveLength(4);
    expect(savedReplies(path.join(runDir, 'replies.jsonl')).size).toBe(3);
    // The file is a log: the failed try stays in it, and the later answer for the same request wins.
    expect(readFileSync(path.join(runDir, 'replies.jsonl'), 'utf8').trim().split('\n')).toHaveLength(4);
    expect(tally(second.values())).toMatchObject({ calls: 3, outcomes: { ok: 3, refused: 0, 'cut-off': 0, error: 0 } });
  });
});

describe('a run with a model that declines some requests', () => {
  const newer = 'claude-sonnet-5-6';
  const older = 'claude-sonnet-5-5';
  const one = 0.007;
  const requests = [request('a', { model: newer }), request('b', { model: newer, user: 'about a toxin' }), request('c', { model: newer })];
  const declines = (category = 'bio') => (params: Anthropic.MessageCreateParamsNonStreaming) => (params.model === newer && String(params.messages[0]!.content).includes('toxin') ? message('', { stop: 'refusal', category }) : message('{"answer":"x"}'));
  const options = (more: Partial<Parameters<typeof run>[2]> = {}) => ({ dir: file('run'), mode: 'live' as const, spend: new Spend(file('spend.jsonl'), 5), expectedOutputTokens: 500, concurrency: 1, pollMs: 1, ...more });

  it('counts a refusal as the model’s own unless a fallback is asked for', async () => {
    const { api, sent } = fake(declines());
    const replies = await run(api, requests, options());
    expect(sent.map((p) => p.model)).toEqual([newer, newer, newer]);
    expect(replies.get('b')).toMatchObject({ outcome: 'refused', category: 'bio', model: newer });
    expect(refusalsIn(replies.values())).toEqual({ bio: 1 });
  });

  it('puts what was declined to the older model, says so, and adds up what both cost', async () => {
    for (const mode of ['live', 'batch'] as const) {
      const { api, sent, batches } = fake(declines());
      const o = options({ mode, fallback: true });
      const replies = await run(api, requests, o);
      expect(replies.get('b')).toMatchObject({ outcome: 'ok', model: older, json: { answer: 'x' }, declinedBy: { model: newer, category: 'bio' } });
      expect(replies.get('a')!.declinedBy).toBeUndefined();
      expect(refusalsIn(replies.values())).toEqual({ bio: 1 });
      // The fallback is asked once, live, whichever way the rest went.
      expect(sent.at(-1)!.model).toBe(older);
      expect(sent).toHaveLength(mode === 'live' ? 4 : 1);
      expect(batches).toHaveLength(mode === 'live' ? 0 : 1);
      const first = mode === 'live' ? one : one / 2;
      expect(replies.get('b')!.cost).toBeCloseTo(first + one, 10);
      expect(tally(replies.values()).cost).toBeCloseTo(3 * first + one, 10);
      // The record of spending has the same total: nothing is counted twice or left out.
      expect(o.spend.total()).toBeCloseTo(3 * first + one, 10);
      expect(new Spend(o.spend.file, 5).total()).toBeCloseTo(3 * first + one, 10);
      // Restarted, it sends nothing.
      await run(api, requests, o);
      expect(sent).toHaveLength(mode === 'live' ? 4 : 1);
    }
  });

  it('picks up a refusal left by an earlier run, and tries again when the fallback’s call failed', async () => {
    let down = true;
    const { api, sent } = fake((params) => (params.model === older && down ? new Error('overloaded') : declines()(params)));
    const o = options({ fallback: true });
    expect((await run(api, requests, o)).get('b')!.outcome).toBe('refused');
    down = false;
    const before = sent.length;
    expect((await run(api, requests, o)).get('b')).toMatchObject({ outcome: 'ok', model: older });
    // Only the fallback was asked: the newer model is not paid to decline twice.
    expect(sent.slice(before).map((p) => p.model)).toEqual([older]);
  });

  it('asks nobody else when the prompt or the subject is what was refused, or when the fallback declines too', async () => {
    for (const category of ['reasoning_extraction', 'general_harms']) {
      const { api, sent } = fake(declines(category));
      expect((await run(api, requests, options({ fallback: true }))).get('b')).toMatchObject({ outcome: 'refused', category });
      expect(sent).toHaveLength(3);
    }
    const both = fake((params) => (String(params.messages[0]!.content).includes('toxin') ? message('', { stop: 'refusal', category: 'bio' }) : message('{"answer":"x"}')));
    const o = options({ fallback: true });
    const reply = (await run(both.api, requests, o)).get('b')!;
    expect(reply).toMatchObject({ outcome: 'refused', model: older, declinedBy: { model: newer } });
    expect(refusalsIn([reply])).toEqual({ bio: 1 });
    await run(both.api, requests, o);
    expect(both.sent).toHaveLength(4);
  });

  it('asks once more, and only once, for a reply that broke its JSON shape', async () => {
    const broke = message('{"answer":', { stop: 'schema_enforcement_failed' as Anthropic.Message['stop_reason'] });
    let left = 1;
    const mended = fake((params) => (String(params.messages[0]!.content).includes('toxin') && left-- > 0 ? broke : message('{"answer":"x"}')));
    const o = options();
    const reply = (await run(mended.api, requests, o)).get('b')!;
    expect(reply).toMatchObject({ outcome: 'ok', json: { answer: 'x' } });
    expect(reply.schemaFailed).toBeUndefined();
    expect(reply.cost).toBeCloseTo(2 * one, 10);
    expect(o.spend.total()).toBeCloseTo(4 * one, 10);
    const never = fake((params) => (String(params.messages[0]!.content).includes('toxin') ? broke : message('{"answer":"x"}')));
    expect((await run(never.api, requests, options())).get('b')).toMatchObject({ outcome: 'error', schemaFailed: true });
    expect(never.sent).toHaveLength(4);
  });
});

describe('the key and its workspace', () => {
  const notScoped = new Anthropic.BadRequestError(400, { type: 'error', error: { type: 'invalid_request_error', message: 'This API key is not scoped to a workspace, so this request must include the anthropic-workspace-id header with the ID of the workspace to use.' } }, undefined, new Headers());

  it('refuses to start without a key', () => {
    expect(() => claudeApi('')).toThrow(KeyError);
  });

  it('sends the workspace with every request when one is given, and not otherwise', () => {
    const headers = (api: ReturnType<typeof claudeApi>) => (api.client as unknown as { _options: { defaultHeaders?: Record<string, string> } })._options.defaultHeaders;
    expect(headers(claudeApi('sk-ant-test', 'wrkspc_test'))).toEqual({ 'anthropic-workspace-id': 'wrkspc_test' });
    expect(headers(claudeApi('sk-ant-test', null))).toBeUndefined();
  });

  it('knows the API’s request for a workspace, and stops a run with what to do about it', async () => {
    expect(needsWorkspace(notScoped)).toBe(true);
    expect(needsWorkspace(new Error('This API key is not scoped to a workspace'))).toBe(false);
    const api: ModelApi = { create: async () => { throw notScoped; }, batchCreate: async () => '', batchEnded: async () => ({ ended: true, processing: 0 }), batchResults: async () => [] };
    await expect(ask(api, request('w1'))).rejects.toThrow(/npm run gen:key/);
    await expect(ask(api, request('w1'))).rejects.toBeInstanceOf(KeyError);
  });
});
