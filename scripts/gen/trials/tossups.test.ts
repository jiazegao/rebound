import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Slot } from '../types';
import { scripted, standIn } from './standin';

// Everything a trial keeps goes to a throwaway bank folder: it has to be named before anything loads ledger.ts.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-tossups-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));
const { BANK_DIR } = await import('../ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { firstGroups, tossupTrial } = await import('./tossups');
const { controlRatings } = await import('./blind');
const { aimsFor, planRun } = await import('../round');
const { trialArgs } = await import('./common');
const { LOCAL_MODEL } = await import('../llm');
const { NEWS_AREAS, saveNews, topicOfArea } = await import('../news');
const { loadLabs } = await import('../labs');
const { loadProfile } = await import('../profile');
const { libraryBuilt } = await import('../library');

const names = loadLabs().labs.map((l) => l.name);
const items = Array.from({ length: 40 }, (_, i) => {
  const area = NEWS_AREAS[i % NEWS_AREAS.length]!.id;
  return { id: `item-${String(i).padStart(2, '0')}`, lab: names[i % 9]!, date: '2026-11-05', url: `https://www.ornl.gov/news/item-${i}`, title: `Item ${i}`, summary: 'Scientists tested a thing. It worked by rule.', topic: topicOfArea(area), area };
});
const options = { name: 'aimed', level: 'HS' as const, tier: 'late' as const, rounds: 2, seed: 301 };
const plan = planRun(options, items, new Set(), { checks: { profile: loadProfile(), labs: loadLabs() } }, '2026-12-22');

describe('how hard a round’s toss-ups should be', () => {
  it('is dealt out as DOE’s own are: most of them easy, a few hard, the same each time', () => {
    const aims = aimsFor(plan.rounds[0]!.slots, 'a seed');
    expect([2, 3, 4].map((a) => [...aims.values()].filter((x) => x === a).length)).toEqual([14, 6, 3]);
    expect([...aims.keys()].every((id) => id.includes('t'))).toBe(true);
    expect(aimsFor(plan.rounds[0]!.slots, 'a seed')).toEqual(aims);
    expect(aimsFor(plan.rounds[0]!.slots, 'another')).not.toEqual(aims);
  });
  it('takes the first slots of a small run in whole idea requests', () => {
    const slot = (id: string, topic: string): Slot => ({ id, level: 'HS', tier: 'late', kind: 'tossup', subject: 'biology', form: 'short_answer', skill: 'recall', topic });
    const slots = [slot('t01', 'a'), slot('t02', 'b'), slot('t03', 'c'), slot('t04', 'a')];
    expect(firstGroups(slots, 2).map((s) => s.id)).toEqual(['t01', 't04']);
    expect(firstGroups(slots, 3).map((s) => s.id)).toEqual(['t01', 't02', 't04']);
    // Two of a topic that are meant to differ in difficulty are asked for apart.
    expect(firstGroups(slots, 2, new Map([['t04', 4]])).map((s) => s.id)).toEqual(['t01', 't02']);
  });
});

describe('DOE’s questions in a blind test', () => {
  it('are kept with their scores, by their public ids, and ours are not', () => {
    const file = controlRatings('pilot', [
      { item: { from: 'ours', source: 'rb-hs-000001', subject: 'biology', kind: 'tossup' }, score: 3 },
      { item: { from: 'doe', source: 'doe-hs-10-r12-t04', subject: 'math', kind: 'tossup' }, score: 2 },
    ]);
    expect(file.results).toEqual([{ id: 'doe-hs-10-r12-t04', level: 'HS', tier: 'late', subject: 'math', kind: 'tossup', score: 2 }]);
    expect(JSON.stringify(file)).not.toContain('rb-hs');
  });
});

describe.skipIf(!libraryBuilt())('the toss-up trial without the API', () => {
  beforeAll(() => {
    saveNews(items);
    mkdirSync(path.join(bank, 'runs', 'aimed'), { recursive: true });
    writeFileSync(path.join(bank, 'runs', 'aimed', 'plan.json'), JSON.stringify(plan));
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterAll(() => void vi.restoreAllMocks());
  // A small run writes no summary into the repository, and nor may this test: every run here has a limit.
  const args = (limit: number) => trialArgs({ model: '', mode: 'live' }, ['--limit', String(limit), '--stage', 'c', '--budget', '30']);

  it('tries a slot that lost its question once more', async () => {
    const lost = plan.rounds[0]!.slots.filter((s) => s.kind === 'tossup').slice(0, 2).map((s) => s.id);
    // The first draft of the one repeats the library, and every idea of the other did.
    const seen = new Map<string, number>();
    const [bad, good] = [scripted({ idea: (s) => (s === lost[1] ? 'same' : 'new'), textRepeats: new Set([lost[0]!]) }), scripted({ idea: () => 'new' })];
    const api = standIn((user, system, params) => {
      const step = system.includes('proposing ideas') ? 'ideas' : system.includes('you write the question out in full') ? 'write' : '';
      const slot = step === 'ideas' ? /<slots>\n([^:]+):/.exec(user)![1]! : (/\bslot (\d+t\d+)\b/.exec(user)?.[1] ?? '');
      if (step) seen.set(`${step}/${slot}`, (seen.get(`${step}/${slot}`) ?? 0) + 1);
      return ((seen.get(`ideas/${slot}`) ?? 0) > 1 || (seen.get(`write/${slot}`) ?? 0) > 1 ? good : bad)(user, system, params);
    });
    const s = (await tossupTrial('aimed', trialArgs({ model: '', mode: 'live' }, ['--limit', '3', '--stage', 'c', '--budget', '30']), api))!;
    expect(s).toMatchObject({ triedAgain: 2, through: s.slots, fellOut: {} });
    rmSync(path.join(bank, 'runs', 'tossups-aimed'), { recursive: true, force: true });
  }, 60_000);

  it('fills only toss-ups, chooses ideas by their ratings, and pays for no screen or solver', async () => {
    const asked: Array<{ model: string; system: string }> = [];
    const answer = scripted({ idea: () => 'new', ideaRating: (_s, n) => [4, 2, 3][n - 1]!, rating: 2 });
    const api = standIn((user, system, params) => {
      asked.push({ model: params.model, system });
      return answer(user, system, params);
    });
    const s = (await tossupTrial('aimed', args(12), api))!;
    expect(s.slots).toBeGreaterThanOrEqual(12);
    expect(s.slots).toBeLessThan(23);
    expect(s).toMatchObject({ through: s.slots, rating: { mean: 2, rated4or5: 0 }, ideas: { repeats: 0, proposed: 3 * s.slots }, marks: { hardWithin: true } });
    // Most are plain and some deep, each by its own instructions.
    expect(Object.keys(s.byReach)).toEqual(['deep', 'plain']);
    expect(new Set(asked.filter((a) => a.system.includes('proposing ideas')).map((a) => a.system)).size).toBe(2);
    expect(s.doe.questions).toBeGreaterThanOrEqual(88);
    // Ideas rated 4, 2 and 3: the aim picks among them, and without one the writer's first would have been taken.
    expect(s.ideas.rated.open.mean).toBe(3);
    expect(s.ideas.rated.withoutAnAim.mean).toBe(4);
    expect(s.ideas.rated.chosen.mean).toBeLessThan(3);
    const who = (text: string) => new Set(asked.filter((a) => a.system.includes(text)).map((a) => a.model));
    expect(who('Answer it as a strong, careful player would')).toEqual(new Set([LOCAL_MODEL]));
    expect(who('you write the question out in full')).toEqual(new Set(['claude-sonnet-5-5']));
    // The judge of the ideas is the pipeline's, and the judge of the finished text is the free one.
    expect(who('You check draft questions')).toEqual(new Set(['claude-haiku-5-5', LOCAL_MODEL]));
    expect(who('You rate how hard a question is')).toEqual(new Set([LOCAL_MODEL, 'claude-opus-5-6']));
    // The questions stay in the bank, and the summary says nothing of them.
    expect(JSON.stringify(s)).not.toMatch(/ZED|Rightname|item-\d/);
    expect(readdirSync(path.join(bank, 'trials')).some((f) => f.startsWith('tossups-aimed-') && f.endsWith('-first-12.json'))).toBe(true);
    const calls = api.calls;
    await tossupTrial('aimed', args(12), api);
    expect(api.calls).toBe(calls);
    // The ideas alone: nothing is written, so nothing is paid for after them.
    const before = asked.length;
    expect(await tossupTrial('aimed', trialArgs({ model: '', mode: 'live' }, ['--limit', '20', '--stage', 'c', '--budget', '30', '--ideas']), api)).toBeNull();
    expect(asked.slice(before).some((a) => a.system.includes('you write the question out in full'))).toBe(false);
    expect(asked.length).toBeGreaterThan(before);
  }, 60_000);
});
