/**
 * Where the pipeline stands: whether a round can be made now, and what each run waits for. Free, and safe at any time.
 *
 *   npm run gen:status
 *
 * It looks at the second solver on this computer, whether a key is set (never what it is), the news items that are left,
 * and whether the bank folder is saved in a repository that is still private; then at every run: what it has spent of its
 * limit, how many of its questions are approved, and the next step. It prints no question. Exits with 1 when something
 * stands in the way of making a round.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { usedNews } from './bank';
import { BANK_DIR, LEDGER_FILE, NOT_APPROVED, readLedger, releaseBlockers } from './ledger';
import { keyVariable, KEY_VARIABLES, LOCAL_MODEL } from './llm';
import { LOCAL_URL, LOCAL_URL_VARIABLE } from './local';
import { assignNews, loadNews, openNews } from './news';
import type { RunPlan } from './round';
import { limitOf, purseOf, SPEND_FILE } from './trials/common';
import type { BankRecord, NewsItem, Slot } from './types';

/** What a round takes: six Energy questions and a spare, and two more for those that fall out. */
export const NEWS_PER_ROUND = 9;

export interface Found {
  what: string;
  /** Whether a round can be made as far as this goes. */
  ok: boolean;
  text: string;
}

/** Whether the second solver answers, and with the model the pipeline was measured with. */
export async function solverState(get: typeof fetch = fetch, url = process.env[LOCAL_URL_VARIABLE]?.trim() || LOCAL_URL): Promise<Found> {
  const what = 'Second solver';
  try {
    const { data } = (await (await get(`${url}/models`, { signal: AbortSignal.timeout(8_000) })).json()) as { data?: Array<{ id?: string; status?: { value?: string } }> };
    const mine = data?.find((m) => m.id === LOCAL_MODEL);
    if (mine && (mine.status?.value ?? 'loaded') === 'loaded') return { what, ok: true, text: `ready: ${LOCAL_MODEL}` };
    return { what, ok: false, text: `the server at ${url} has ${data?.map((m) => m.id).join(', ') || 'no model'} loaded, not ${LOCAL_MODEL}. Load that one.` };
  } catch {
    return { what, ok: false, text: `nothing answers at ${url}. Start ${LOCAL_MODEL} there.` };
  }
}

/** A GitHub repository's "owner/name" from its remote's address, or null. */
export const repositoryOf = (remote: string): string | null => /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(remote.trim())?.[1] ?? null;

/**
 * Whether the bank is saved elsewhere, and still private: GitHub tells a stranger that a private repository does not
 * exist. Unreleased questions in a public one would be spoiled for every team, so nothing may be pushed to it then.
 */
export async function bankState(git: (...args: string[]) => string, get: typeof fetch = fetch): Promise<Found> {
  const what = 'Question bank';
  let remote: string;
  try {
    remote = git('remote', 'get-url', 'origin').trim();
  } catch {
    return { what, ok: true, text: 'kept on this computer only: its folder is no checkout of a repository. Make it one of a private repository, or its paid replies can be lost.' };
  }
  const changed = git('status', '--porcelain').split('\n').filter(Boolean).length;
  let ahead = 0;
  try {
    ahead = Number(git('rev-list', '--count', '@{upstream}..HEAD').trim());
  } catch {
    // A branch that was never pushed has no upstream to count from.
  }
  const saved = changed ? `${changed} files not committed` : ahead ? `${ahead} commits not pushed` : 'saved and pushed';
  const repository = repositoryOf(remote);
  if (!repository) return { what, ok: true, text: `${saved}. Its remote is not on GitHub: check by hand that it is private.` };
  try {
    const { status } = await get(`https://api.github.com/repos/${repository}`, { signal: AbortSignal.timeout(8_000) });
    if (status === 404) return { what, ok: true, text: `${saved}; its repository is private` };
    if (status === 200) return { what, ok: false, text: `ITS REPOSITORY IS PUBLIC. Push nothing to it: anyone could read the questions. (${saved})` };
    return { what, ok: true, text: `${saved}. GitHub answered ${status}, so whether it is private is not known: check before a push.` };
  } catch {
    return { what, ok: true, text: `${saved}. GitHub cannot be reached, so whether it is private is not known: check before a push.` };
  }
}

export function keyState(variable = keyVariable()): Found {
  return variable ? { what: 'API key', ok: true, text: `set (${variable})` } : { what: 'API key', ok: false, text: `not set: neither ${KEY_VARIABLES.join(' nor ')} is there. It belongs in an environment variable, and never in a chat or a file.` };
}

/** How many rounds could be given news from these items, one after another. A round takes few from any one lab or area, so a pile of them may do for none. */
function roundsOf(open: readonly NewsItem[]): number {
  const slots = Array.from({ length: 6 }, (_, i) => ({ id: `${i}`, subject: 'energy', topic: '' }) as Slot);
  const byId = new Map(open.map((x) => [x.id, x]));
  let left = [...open];
  for (let n = 0; ; n++) {
    if (left.length < NEWS_PER_ROUND) return n;
    try {
      const given = new Set(assignNews(slots, left, byId).map((s) => s.newsId));
      // The spare, and the slots that are filled again, take the rest of what a round uses.
      left = left.filter((x) => !given.has(x.id)).slice(NEWS_PER_ROUND - slots.length);
    } catch {
      return n;
    }
  }
}

export function newsState(open: readonly NewsItem[]): Found {
  const rounds = roundsOf(open);
  const text = rounds >= 1 ? `enough for about ${rounds} round${rounds === 1 ? '' : 's'}` : `${open.length < NEWS_PER_ROUND ? `and a round takes about ${NEWS_PER_ROUND}` : 'but from too few labs or areas of science: a round takes at most two of each'}. npm run gen:news collects more, for a cent or two.`;
  return { what: 'Lab news', ok: rounds >= 1, text: `${open.length} items open, ${text}` };
}

export interface RunState {
  name: string;
  slots: number;
  approved: number;
  /** Questions in a place, and spares, that no person has decided on. */
  toRead: number;
  sparesToRead: number;
  /** Changes asked for and places left empty, which revise.ts sees to. */
  toRevise: number;
  spent: number;
  limit: number;
  next: string;
}

/** What a run waits for. `page` is the review page to open. */
export function runState(plan: Pick<RunPlan, 'name' | 'rounds' | 'limit'>, records: readonly BankRecord[], spent: number, page = 'review.html'): RunState {
  const { name } = plan;
  const rounds = new Set(plan.rounds.map((r) => `${name}-${r.round}`));
  const live = records.filter((r) => r.status !== 'rejected' && r.status !== 'retired');
  const placed = live.filter((r) => r.place && rounds.has(r.place.round));
  const spares = live.filter((r) => r.status === 'spare' && r.made.run === name);
  const open = (r: BankRecord) => !r.review || r.review.decision === 'unsure';
  const slots = plan.rounds.reduce((a, r) => a + r.slots.length, 0);
  const approved = placed.filter((r) => releaseBlockers(r).length === 0).length;
  const toRead = placed.filter(open).length;
  const toRevise = [...placed, ...spares].filter((r) => r.review?.decision === 'change').length + (placed.length ? slots - placed.length : 0);
  const stopped = placed.filter((r) => r.review?.decision === 'approved' && releaseBlockers(r).some((b) => b !== NOT_APPROVED)).length;
  const next = !placed.length
    ? `not finished: npx tsx scripts/gen/round.ts --name ${name} goes on from where it stopped`
    : toRevise
      ? `npm run gen:revise -- --name ${name}`
      : toRead
        ? `a person reads rounds/${name}/${page}`
        : stopped
          ? `${stopped} approved questions are stopped by a check: see rounds/${name}/review.html`
          : 'ready to play';
  return { name, slots, approved, toRead, sparesToRead: spares.filter(open).length, toRevise, spent, limit: limitOf(plan), next };
}

/** The page of a run's folder to open: the latest further one, or the whole one. */
export function pageOf(files: readonly string[]): string {
  const further = files.map((f) => /^review-(\d+)\.html$/.exec(f)).filter((m) => m !== null).map((m) => Number(m[1]));
  return further.length ? `review-${Math.max(...further)}.html` : 'review.html';
}

async function main(): Promise<boolean> {
  const records = readLedger(LEDGER_FILE);
  const git = (...args: string[]) => execFileSync('git', ['-C', BANK_DIR, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  // Rebound's own repository holds the bank folder when it has none of its own: that one is public, and ignores it.
  const own = existsSync(path.join(BANK_DIR, '.git'));
  const [solver, bank] = await Promise.all([solverState(), bankState(own ? git : () => { throw new Error('no repository'); })]);
  const runs = path.join(BANK_DIR, 'runs');
  const plans = (existsSync(runs) ? readdirSync(runs).sort() : []).map((name) => path.join(runs, name, 'plan.json')).filter((file) => existsSync(file)).map((file) => JSON.parse(readFileSync(file, 'utf8')) as RunPlan);
  // An item is taken from the day a run is planned with it, though no question of it is in the ledger yet.
  const taken = new Set([...usedNews(records), ...plans.flatMap((p) => [...p.rounds.flatMap((r) => [...r.slots, ...r.spares]).flatMap((s) => (s.newsId ? [s.newsId] : [])), ...Object.values(p.refills)])]);
  const found = [solver, keyState(), newsState(openNews(loadNews(), taken)), bank];
  for (const f of found) console.log(`${f.ok ? 'ok  ' : 'STOP'}  ${f.what.padEnd(14)} ${f.text}`);

  const spent = new Map<string, number>();
  for (const line of existsSync(SPEND_FILE) ? readFileSync(SPEND_FILE, 'utf8').split('\n') : []) {
    if (!line.trim()) continue;
    const { stage, cost } = JSON.parse(line) as { stage?: string; cost: number };
    if (stage) spent.set(stage, (spent.get(stage) ?? 0) + cost);
  }
  for (const plan of plans) {
    const dir = path.join(BANK_DIR, 'rounds', plan.name);
    const s = runState(plan, records, spent.get(purseOf(plan.name).name) ?? 0, pageOf(existsSync(dir) ? readdirSync(dir) : []));
    console.log(`\n${s.name}: ${s.approved} of ${s.slots} approved, $${s.spent.toFixed(2)} spent of $${s.limit.toFixed(2)}${s.toRead || s.sparesToRead ? `; to read: ${s.toRead} in the round and ${s.sparesToRead} spare${s.sparesToRead === 1 ? '' : 's'}` : ''}\n  Next: ${s.next}`);
  }
  return found.every((f) => f.ok);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((ok) => process.exit(ok ? 0 : 1), (err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
