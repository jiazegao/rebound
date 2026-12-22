import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { scripted, standIn } from './trials/standin';

// Everything a run keeps goes to a throwaway bank folder: it has to be named before anything loads ledger.ts.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-steer-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));
const { BANK_DIR, readLedger } = await import('./ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { main } = await import('./round');
const { NEWS_AREAS, saveNews, topicOfArea } = await import('./news');
const { loadLabs } = await import('./labs');
const { libraryBuilt } = await import('./library');

const names = loadLabs().labs.map((l) => l.name);
const items = Array.from({ length: 60 }, (_, i) => {
  const area = NEWS_AREAS[i % NEWS_AREAS.length]!.id;
  return { id: `item-${String(i).padStart(2, '0')}`, lab: names[i % 9]!, date: '2026-11-05', url: `https://www.ornl.gov/news/item-${i}`, title: `Item ${i}`, summary: 'Scientists tested a thing. It worked by rule.', topic: topicOfArea(area), area };
});

describe.skipIf(!libraryBuilt())('a round whose toss-ups come out harder than DOE’s', () => {
  beforeAll(() => {
    saveNews(items);
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterAll(() => void vi.restoreAllMocks());

  it('has as many of them written again as it takes, from easier ideas', async () => {
    // Every toss-up is rated 4 at its first writing and 2 after that. Its second idea is the easy one.
    const drafts = new Map<string, number>();
    const again: Array<{ slot: string; idea: number }> = [];
    const [hard, easy] = [4, 2].map((score) => scripted({ idea: () => 'new', ideaRating: (_s, n) => (n === 2 ? 2 : 4), rating: (slot) => (slot.includes('t') ? score : Number(slot.replace(/\D/g, '')) % 2 ? 3 : 2) }));
    const api = standIn((user, system, params) => {
      const slot = /\bslot (\d+s?[tb]\d+)\b/.exec(user)?.[1] ?? '';
      if (system.includes('you write the question out in full')) {
        drafts.set(slot, (drafts.get(slot) ?? 0) + 1);
        if (drafts.get(slot) === 2) again.push({ slot, idea: Number(/Answer: Answer (\d)/.exec(user)![1]) });
      }
      return ((drafts.get(slot) ?? 0) > 1 ? easy : hard)!(user, system, params);
    });
    const summary = await main(['--name', 'steer', '--rounds', '1', '--seed', '77', '--budget', '60'], api);
    const round = summary.rounds[0]!;
    expect(round.findings.filter((f) => f.code === 'rating-mean')).toEqual([]);
    expect(Math.abs(round.ratingByKind.tossup.ours! - round.ratingByKind.tossup.doe!)).toBeLessThanOrEqual(0.25);
    // More than one more pass only because some of the stand-in's second drafts are near copies of its first ones.
    expect(round.passes).toBeGreaterThanOrEqual(2);
    // Each took its easy idea when it was asked again, and not every toss-up was: the round needs no more than this.
    expect(again.length).toBeGreaterThan(10);
    expect(again.length).toBeLessThan(23);
    expect(again.every((a) => a.idea === 2 && a.slot.includes('t'))).toBe(true);
    expect(readLedger().filter((r) => r.place)).toHaveLength(46);
  }, 60_000);
});
