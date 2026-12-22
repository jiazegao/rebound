/**
 * What the trials share. A trial runs one model step on a fixed test set and scores it: it costs money, so it
 * is run by hand (npm run gen:trial:… ), never by `npm test`. Replies are kept in the bank folder (ledger.ts),
 * so a trial that is stopped or repeated does not pay twice; its summary is written to scripts/gen/data/trials/.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { BANK_DIR } from '../ledger';
import { DATA_DIR } from '../library';
import { BudgetError, isLocal, KeyError, refusalsIn, run, Spend, tally, type ModelApi, type ModelReply, type ModelRequest } from '../llm';
import { everyModel } from '../workspace';

/** The most the whole of stage B may spend, in dollars, unless --budget says otherwise. */
export const STAGE_BUDGET = 40;

/**
 * Stage C has money of its own, $30, set on 22 December 2026: what was spent before does not count toward it.
 * `--stage c` counts a trial there, with that limit.
 */
export const STAGE_C = { name: 'stage-c', budget: 30 } as const;

/**
 * From stage D on each run has money of its own, for making it and for putting it right after its reviews: $10 unless
 * --budget says otherwise, as the user set it for the first one. The second pilot's was stage C's.
 */
export const RUN_BUDGET = 10;
export const purseOf = (run: string): { name: string; budget: number } => (run === 'pilot' ? STAGE_C : { name: `run-${run}`, budget: RUN_BUDGET });

/**
 * What a run may spend in all: the limit just asked for (--budget), or the one it was last given, or the usual one. A new
 * limit is written into the run's plan, so that a later command without the flag cannot spend past what was agreed.
 */
export function limitOf(plan: { name: string; limit?: number }, asked = ''): number {
  if (asked) {
    const limit = Number(asked);
    if (!(limit >= 0)) throw new Error('--budget is a number of dollars: what the run may spend in all.');
    plan.limit = limit;
  }
  return plan.limit ?? purseOf(plan.name).budget;
}

export const SPEND_FILE = path.join(BANK_DIR, 'spend.jsonl');
export const TRIALS_DIR = path.join(DATA_DIR, 'trials');

export interface TrialArgs {
  model: string;
  mode: 'live' | 'batch';
  /** Only the first so many items: a small paid run to measure before the full one. */
  limit: number;
  budget: number;
  /** Count the spending to this stage alone, and hold only its own to the budget. */
  stage?: string;
  flags: Set<string>;
}

export function trialArgs(defaults: { model: string; mode: 'live' | 'batch' }, argv = process.argv.slice(2)): TrialArgs {
  const value = (name: string) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const mode = value('mode') ?? defaults.mode;
  if (mode !== 'live' && mode !== 'batch') throw new Error('--mode is live or batch.');
  const limit = Number(value('limit') ?? 0);
  const named = value('stage')?.toLowerCase();
  if (named !== undefined && named !== 'c') throw new Error('--stage is c: stage C is the only one with money of its own.');
  const budget = Number(value('budget') ?? (named ? STAGE_C.budget : STAGE_BUDGET));
  if (!Number.isInteger(limit) || limit < 0 || !(budget > 0)) throw new Error('--limit is a whole number and --budget a number of dollars.');
  return { model: value('model') ?? defaults.model, mode, limit, budget, ...(named ? { stage: STAGE_C.name } : {}), flags: new Set(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2))) };
}

/** What collecting lab news may cost in all, unless --budget says otherwise: 55 items came to about 13 cents. */
export const NEWS_PURSE = { name: 'news', budget: 1 } as const;

/** A repeatable source of random numbers (mulberry32): the same seed always gives the same sample. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** A number from a text, so a seed can depend on a name. */
export function seedOf(text: string, base = 20261121): number {
  let h = base >>> 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h ^ text.charCodeAt(i), 0x01000193) + 0x9e3779b1) >>> 0;
  return h;
}

/**
 * Send a trial's requests and return the replies by request id. `name` names the folder the replies are kept
 * in: give it the prompt's version, so a changed prompt starts afresh and an unchanged one is not paid for twice.
 *
 * `fallback` sends what the model declines to its older sibling. It is for a trial of a whole set-up, as the
 * pipeline would run it. A trial that measures one model leaves it out, and its refusals are counted.
 */
export async function runTrial(name: string, requests: readonly ModelRequest[], args: TrialArgs, expectedOutputTokens: number, api: ModelApi = everyModel(), fallback = false): Promise<Map<string, ModelReply>> {
  const spend = new Spend(SPEND_FILE, args.budget, args.stage);
  const before = spend.total();
  // A model on this computer takes no batches and answers one call at a time.
  const here = requests.length > 0 && requests.every((r) => isLocal(r.model));
  const mode = here ? 'live' : args.mode;
  console.log(`${name}: ${requests.length} requests, ${here ? 'on this computer' : mode}. Spent so far: $${before.toFixed(2)} of the $${args.budget.toFixed(2)} limit${args.stage ? ` of ${args.stage}` : ''}.`);
  const replies = await run(api, requests, { dir: path.join(BANK_DIR, 'runs', name), mode, spend, expectedOutputTokens, concurrency: here ? 1 : 6, pollMs: 30_000, fallback, log: (line) => console.log(`  ${line}`) });
  const mine = requests.map((r) => replies.get(r.id)).filter((r): r is ModelReply => !!r);
  const t = tally(mine);
  console.log(`  ${t.outcomes.ok} answered, ${t.outcomes.refused} refused, ${t.outcomes['cut-off']} cut off, ${t.outcomes.error} failed. This run cost $${(spend.total() - before).toFixed(3)}; these replies cost $${t.cost.toFixed(3)} in all.`);
  const others = mine.filter((r) => r.declinedBy && r.outcome === 'ok').length;
  const refusals = refusalsIn(mine);
  if (Object.keys(refusals).length) console.log(`  Declined by the model asked: ${Object.entries(refusals).map(([category, n]) => `${n} ${category}`).join(', ')}${fallback ? `; its fallback answered ${others}` : ''}.`);
  return replies;
}

/** Run a trial's script, ending with a plain message, not a stack trace, when the key or the limit stops it. */
export function trial(main: () => Promise<void>): void {
  main().catch((err: unknown) => {
    if (err instanceof KeyError || err instanceof BudgetError) console.error(`Stopped: ${err.message}`);
    else console.error(err);
    process.exit(1);
  });
}

/** Tokens and dollars per call, for the measured cost table. */
export function perCall(replies: readonly ModelReply[]) {
  const t = tally(replies);
  const n = Math.max(1, t.calls);
  const round = (x: number) => Math.round(x);
  const refusals = refusalsIn(replies);
  return {
    calls: t.calls,
    outcomes: t.outcomes,
    ...(Object.keys(refusals).length ? { refusals } : {}),
    batch: replies.some((r) => r.batch),
    meanTokens: { input: round(t.usage.input / n), cacheRead: round(t.usage.cacheRead / n), cacheWrite: round(t.usage.cacheWrite / n), output: round(t.usage.output / n), thinking: round(t.usage.thinking / n) },
    searches: t.usage.searches,
    cost: Math.round(t.cost * 10_000) / 10_000,
    costPerCall: Math.round((t.cost / n) * 1_000_000) / 1_000_000,
  };
}

export function writeSummary(name: string, summary: unknown): string {
  mkdirSync(TRIALS_DIR, { recursive: true });
  const file = path.join(TRIALS_DIR, `${name}.json`);
  writeFileSync(file, `${JSON.stringify(summary, null, 1)}\n`);
  return file;
}

/** The chance that a value drawn from `high` beats one drawn from `low` (ties count half): 0.5 is no better than a coin. */
export function separation(low: readonly number[], high: readonly number[]): number {
  if (low.length === 0 || high.length === 0) return 0.5;
  let wins = 0;
  for (const h of high) for (const l of low) wins += h > l ? 1 : h === l ? 0.5 : 0;
  return wins / (low.length * high.length);
}
