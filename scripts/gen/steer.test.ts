import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { scripted, standIn } from './trials/standin';

// Everything a run keeps goes to a throwaway bank folder: it has to be named before anything loads ledger.ts.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-steer-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));
const { BANK_DIR, readLedger, writeLedger } = await import('./ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { main } = await import('./round');
const { main: revise } = await import('./revise');
const { card, decideBefore, listText } = await import('./review');
const { runGroups, undecided } = await import('./packet');
const { NEWS_AREAS, saveNews, topicOfArea } = await import('./news');
const { loadLabs } = await import('./labs');
const { loadProfile } = await import('./profile');
const { libraryBuilt } = await import('./library');

const rules = { profile: loadProfile(), labs: loadLabs() };
const names = rules.labs.labs.map((l) => l.name);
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

  it('can be read and put right by someone else before its reviewer sees it, who still opens the whole page', async () => {
    const records = readLedger();
    const plan = JSON.parse(readFileSync(path.join(bank, 'runs', 'steer', 'plan.json'), 'utf8')) as Parameters<typeof runGroups>[0];
    const open = undecided(runGroups(plan, records));
    expect(open.map((x) => x.label)).toEqual(['Round 1', 'Spares']);
    expect(open[0]!.records).toHaveLength(46);
    const r = open[0]!.records.find((x) => x.slot!.form === 'short_answer' && x.slot!.skill !== 'computation' && x.question.subject !== 'energy')!;
    const text = listText(card(r, 'Round 1', () => undefined));
    expect(text).toContain(`${r.id} · `);
    expect(text).toContain(`\n  ${r.question.stem}\n  ANSWER: ${r.question.answer}`);
    // What the checks found in order is left out, so that what is worth a look stands out.
    expect(text).not.toContain('First solver: Agrees');

    // One is reworded, and another thrown out: a new question takes its place.
    const out = open[0]!.records.find((x) => x.id !== r.id && x.question.subject === 'physics' && x.question.kind === 'bonus')!;
    const stem = r.question.stem.replace('What single word names', 'What one word names');
    // The run's own spares are nobody's to use yet: no person has approved them.
    const notes = [{ id: r.id, do: 'change', why: 'It reads better so.', words: { stem } }, { id: out.id, do: 'reject', why: 'The same sum as an earlier round.' }] as const;
    const noted = decideBefore(records, notes, 'Claude', rules);
    // A note can be taken back while nothing has come of it, by whoever wrote it.
    const back = notes.map((n) => ({ id: n.id, do: 'keep' as const, why: 'It costs too much.' }));
    expect(decideBefore(noted, back, 'Claude', rules)).toEqual(records);
    expect(() => decideBefore(noted, back, 'Another', rules)).toThrow(/no note of yours/);
    expect(() => decideBefore(records, back, 'Claude', rules)).toThrow(/no note of yours/);
    writeLedger(noted);
    const answer = scripted({ idea: () => 'new', rating: 2 });
    const report = (await revise(['--name', 'steer', '--budget', '60'], standIn((user, system, params) => answer(user, system, params))))!;
    expect(report.changes).toMatchObject({ asked: 1, passed: [r.id] });
    expect(report.rounds[0]!.moves).toEqual([{ slot: out.place!.slot, in: expect.stringMatching(/^rb-hs-/), out: null, written: true }]);
    expect(() => decideBefore(readLedger(), back.slice(1), 'Claude', rules)).toThrow(/its place has been filled since/);
    expect(readLedger().find((x) => x.id === out.id)).toMatchObject({ status: 'rejected', ended: { step: 'review', reason: 'The same sum as an earlier round.' } });
    const now = readLedger().find((x) => x.id === r.id)!;
    expect(now).toMatchObject({ rev: 2, status: 'placed', earlier: [{ review: { by: 'Claude', decision: 'change', note: 'It reads better so.' } }] });
    expect(now.review).toBeUndefined();
    // Nobody has decided anything yet, so there is no page of only the new.
    expect(readdirSync(path.join(bank, 'rounds', 'steer')).filter((f) => f.startsWith('review'))).toEqual(['review.html']);
    expect(readFileSync(path.join(bank, 'rounds', 'steer', 'review.html'), 'utf8')).toContain('What one word names');

    // Words a person has approved are theirs.
    const approved = readLedger().map((x) => (x.id === r.id ? { ...x, status: 'approved' as const, review: { by: 'A reader', at: '', decision: 'approved' as const } } : x));
    for (const what of ['change', 'reject'] as const) expect(() => decideBefore(approved, [{ id: r.id, do: what, why: 'Again.' }], 'Claude', rules)).toThrow(/A reader has approved/);
    // They can still change their mind in a chat: the note is then filed in their name.
    expect(decideBefore(approved, [{ id: r.id, do: 'reject', why: 'On second thoughts, too easy.' }], 'A reader', rules).find((x) => x.id === r.id)).toMatchObject({ status: 'rejected', review: { by: 'A reader', decision: 'rejected' } });
    // One note that cannot be used stops them all, and each fault is named.
    const faults = [
      { id: 'rb-hs-999999', do: 'reject', why: 'x' },
      { id: r.id, do: 'change', why: ' ' },
      { id: out.id, do: 'change', why: 'x', words: { stem: `${out.question.stem} Name it` } },
      { id: open[0]!.records.at(-1)!.id, do: 'change', why: 'x', words: { question: 'x' } },
    ] as unknown as Parameters<typeof decideBefore>[1];
    expect(() => decideBefore(records, faults, 'Claude', rules)).toThrow(/not in the ledger[^]*"why" is empty[^]*may hold format, stem[^]*break a house rule/);
    expect(() => decideBefore(records, notes, ' ', rules)).toThrow(/who asks/);
  }, 60_000);
});
