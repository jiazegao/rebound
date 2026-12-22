/**
 * A model that runs on this computer, as a `ModelApi` (llm.ts): the pipeline's second blind solver.
 *
 * The writer and the first solver are both Claude models, and models from one company can share a wrong belief. So a
 * second one, from another company, answers every question as well: Qwen 4 35B A3B, served on this computer behind
 * the address most local servers share (OpenAI's chat completions). It costs nothing a call.
 *
 * Only what a blind solver needs is translated: the instructions, the question, the JSON shape, the effort and the
 * most tokens a reply may take. It has no tools and takes no batches. The reply comes back in the shape of a Claude
 * API message, so nothing after this file knows the difference.
 *
 * The address is REBOUND_SOLVER_URL, or the one below. The server answers with whatever model it has loaded,
 * whatever name it is asked for, so every reply is checked for the name of the model that gave it: another model's
 * answers must never be recorded as this one's.
 */
import type Anthropic from '@anthropic-ai/sdk';
import { KeyError, LOCAL_MODEL, type ModelApi } from './llm';

export const LOCAL_URL_VARIABLE = 'REBOUND_SOLVER_URL';
export const LOCAL_URL = 'http://127.0.0.1:47831/v1';

type Params = Anthropic.MessageCreateParamsNonStreaming;

/** The parts of a chat completion that are read. */
interface Completion {
  model?: string;
  choices?: Array<{ message?: { content?: string | null }; finish_reason?: string }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number; completion_tokens_details?: { reasoning_tokens?: number } };
  error?: { code?: string; type?: string; message?: string } | string;
}

export interface LocalOptions {
  url?: string;
  fetch?: typeof fetch;
  /** Milliseconds to wait before each further try when the server is busy, loading or not answering. */
  waits?: number[];
  /** The longest one reply may take, in milliseconds. */
  timeout?: number;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The body of a chat completion for a pipeline request. */
export function toCompletion(params: Params): Record<string, unknown> {
  if (params.tools?.length) throw new Error('The model on this computer has no tools: give it only steps that need none.');
  const system = typeof params.system === 'string' ? params.system : (params.system ?? []).map((b) => b.text).join('\n\n');
  const schema = params.output_config?.format?.schema;
  return {
    model: params.model,
    messages: [{ role: 'system', content: system }, ...params.messages.map((m) => ({ role: m.role, content: String(m.content) }))],
    max_tokens: params.max_tokens,
    ...(params.output_config?.effort ? { reasoning_effort: params.output_config.effort } : {}),
    ...(schema ? { response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } } } : {}),
  };
}

/** A chat completion in the shape of a Claude API message. */
function toMessage(model: string, text: string, stop: string, usage: Completion['usage']): Anthropic.Message {
  return {
    id: 'local',
    type: 'message',
    role: 'assistant',
    model,
    content: text ? [{ type: 'text', text, citations: null }] : [],
    stop_reason: stop,
    stop_sequence: null,
    stop_details: null,
    usage: {
      input_tokens: usage?.prompt_tokens ?? 0,
      output_tokens: usage?.completion_tokens ?? 0,
      output_tokens_details: { thinking_tokens: usage?.completion_tokens_details?.reasoning_tokens ?? 0 },
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
      server_tool_use: null,
    },
  } as unknown as Anthropic.Message;
}

/**
 * Whether a value has the shape asked for, as far as the steps' schemas go: objects with their required fields, lists,
 * plain types and fixed choices. The server only makes sure that a reply is one JSON object, so a reply can come
 * without a field (seen once in 92 on 22 December 2026) or with a choice that was not offered.
 */
export function fits(value: unknown, schema: Record<string, unknown>): boolean {
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) return false;
  switch (schema.type) {
    case 'object': {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
      const fields = value as Record<string, unknown>;
      const properties = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
      return ((schema.required as string[] | undefined) ?? []).every((k) => k in fields) && Object.entries(properties).every(([k, s]) => !(k in fields) || fits(fields[k], s));
    }
    case 'array':
      return Array.isArray(value) && value.every((v) => fits(v, (schema.items ?? {}) as Record<string, unknown>));
    case 'integer':
      return Number.isInteger(value);
    case 'string':
    case 'number':
    case 'boolean':
      return typeof value === schema.type;
    default:
      return true;
  }
}

/** The same for a reply's text. */
function textFits(text: string, schema: Record<string, unknown>): boolean {
  try {
    return fits(JSON.parse(text), schema);
  } catch {
    return false;
  }
}

const errorOf = (body: Completion | null): { code: string; message: string } => {
  const e = body?.error;
  if (!e) return { code: '', message: '' };
  return typeof e === 'string' ? { code: '', message: e } : { code: e.code ?? e.type ?? '', message: e.message ?? '' };
};

/** The model on this computer. Nothing is sent until the first call. */
export function localApi(options: LocalOptions = {}): ModelApi {
  const url = (options.url ?? process.env[LOCAL_URL_VARIABLE]?.trim()) || LOCAL_URL;
  const send = options.fetch ?? fetch;
  const waits = options.waits ?? [2_000, 5_000, 15_000, 30_000];
  const noBatches = async (): Promise<never> => {
    throw new Error('The model on this computer takes no batches: send its calls live.');
  };
  return {
    async create(params) {
      const body = JSON.stringify(toCompletion(params));
      let trouble = '';
      for (let attempt = 0; attempt <= waits.length; attempt++) {
        if (attempt > 0) await wait(waits[attempt - 1]!);
        let response: Response;
        try {
          response = await send(`${url}/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(options.timeout ?? 10 * 60_000) });
        } catch (err) {
          // Too long an answer is one lost call. A server that cannot be reached is tried again, and then stops the run.
          if (err instanceof Error && err.name === 'TimeoutError') throw new Error('The model on this computer took too long to answer.');
          trouble = err instanceof Error && err.cause instanceof Error ? err.cause.message : String(err);
          continue;
        }
        const reply = (await response.json().catch(() => null)) as Completion | null;
        const { code, message } = errorOf(reply);
        if (response.ok && reply && !code) {
          if (reply.model !== params.model) throw new KeyError(`The server at ${url} has "${reply.model ?? 'an unnamed model'}" loaded, not "${params.model}". Load that model, then run this again.`);
          const choice = reply.choices?.[0];
          const text = choice?.message?.content ?? '';
          const schema = params.output_config?.format?.schema as Record<string, unknown> | undefined;
          const stop = choice?.finish_reason === 'length' ? 'max_tokens' : schema && !textFits(text, schema) ? 'schema_enforcement_failed' : 'end_turn';
          return toMessage(params.model, text, stop, reply.usage);
        }
        // The server checks the JSON shape itself and gives an error, not the text, when it is broken. llm.ts asks once more for such a reply.
        if (code === 'structured_output_failed') return toMessage(params.model, '', /finish_reason=length/.test(message) ? 'max_tokens' : 'schema_enforcement_failed', undefined);
        if (response.status === 401 || response.status === 403) throw new KeyError(`The server at ${url} refused the call (${response.status}).`);
        trouble = `${response.status}${message ? `: ${message}` : ''}`;
        // Busy (409, 429) or loading the model (503) passes; anything else is a fault of this one call.
        if (![409, 429, 503].includes(response.status)) throw new Error(`The model on this computer answered with an error (${trouble}).`);
      }
      throw new KeyError(`The model on this computer is not answering at ${url} (${trouble}). Start ${LOCAL_MODEL} there, then run this again.`);
    },
    batchCreate: noBatches,
    batchEnded: noBatches,
    batchResults: noBatches,
  };
}
