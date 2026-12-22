import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { BankRecord } from '../types';
import { standIn } from './standin';

// The ledger that is read, and everything that is written, is in a throwaway bank folder, named before ledger.ts loads.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-blind-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));
const { BANK_DIR, writeLedger } = await import('../ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { audit, auditList, blindTest, mixed, placedOf } = await import('./blind');
const { trialArgs } = await import('./common');
const { libraryBuilt, loadLibrary, tierOf } = await import('../library');
const { LOCAL_MODEL } = await import('../llm');
const { buildIndex } = await import('../search');

const record = (n: number, more: Partial<BankRecord> = {}): BankRecord => ({
  id: `rb-hs-${String(n).padStart(6, '0')}`,
  rev: 1,
  status: 'placed',
  level: 'HS',
  question: { kind: n % 2 ? 'tossup' : 'bonus', subject: n % 3 ? 'biology' : 'physics', format: 'short_answer', stem: `What single word names the zorv${n} plink${n} quast${n} of thing ${n}?`, answer: `OURS${n}`, accept: [], reject: [] },
  slot: { id: `1t0${n}`, level: 'HS', tier: 'late', kind: 'tossup', subject: 'biology', form: 'short_answer', skill: 'recall', topic: 'biology.cells' },
  idea: { answer: `Ours ${n}`, fact: 'Plants take in carbon dioxide through their stomata.', cue: 'By the pores of a leaf.' },
  sources: [],
  made: { run: 'demo', at: '2026-12-22T00:00:00.000Z', by: 'claude-sonnet-5-5' },
  checks: { source: { passed: true, at: '', by: '', textHash: '', details: { claim: 'Guard cells open and close the stomata of a leaf.' } } },
  released: [],
  place: { round: 'demo-1', slot: `t0${n}` },
  ...more,
});

describe.skipIf(!libraryBuilt())('the blind test without the API', () => {
  const library = loadLibrary();
  const records = [1, 2, 3, 4, 5, 6].map((n) => record(n)).concat([record(7, { status: 'spare', place: undefined }), record(8, { made: { run: 'another', at: '', by: '' } })]);
  beforeAll(() => {
    writeLedger(records);
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterAll(() => void vi.restoreAllMocks());

  it('sets a DOE question of a late round, of the same category and kind, beside each of ours, in an order that tells nothing', () => {
    const placed = placedOf(records, 'demo');
    expect(placed).toHaveLength(6);
    const items = mixed(placed, library, new Set(), 'a seed');
    expect(items.map((i) => i.id)).toEqual(Array.from({ length: 12 }, (_, i) => `q${String(i + 1).padStart(3, '0')}`));
    const key = (i: (typeof items)[number]) => `${i.subject}/${i.kind}`;
    const of = (from: string) => items.filter((i) => i.from === from).map(key).sort();
    expect(of('doe')).toEqual(of('ours'));
    const rounds = new Map(library.map((x) => [x.question.id, x]));
    for (const i of items.filter((x) => x.from === 'doe')) expect([rounds.get(i.source)!.level, tierOf(rounds.get(i.source)!.round)]).toEqual(['HS', 'late']);
    expect(new Set(items.map((i) => i.source)).size).toBe(12);
    expect(mixed(placed, library, new Set(), 'a seed')).toEqual(items);
    // A question left out of the draw does not come up.
    const out = new Set(items.filter((i) => i.from === 'doe').map((i) => i.source));
    expect(mixed(placed, library, out, 'a seed').some((i) => out.has(i.source))).toBe(false);
  });

  it('counts both sets the same way, and has what is doubted in ours ruled on again', async () => {
    const seen: string[] = [];
    const api = standIn((user, system, params) => {
      if (system.includes('Answer it as a strong, careful player would')) {
        seen.push(user);
        const n = /of thing (\d)\?/.exec(user)?.[1];
        // The first solver gets every one of ours; the second misses number 2. Neither knows DOE's.
        const right = n && !(n === '2' && params.model === LOCAL_MODEL);
        return { answer: right ? `OURS${n}` : 'no idea', letter: '', confidence: 4, otherAnswers: [], problems: [], remarks: [], seconds: 3, difficulty: n ? 3 : 2 };
      }
      if (system.includes('You help judge answers')) return { compare: 'By rule.', verdict: 'reject' };
      if (system.includes('You rate how hard a question is')) return { reason: 'By rule.', score: /of thing/.test(user) ? 3 : 2 };
      if (system.includes('You are the last check')) return { ruling: 'key right', answer: '', reason: 'By rule.', fix: { stem: '', accept: [], reject: [] } };
      throw new Error('an unknown step');
    });
    const s = await blindTest('demo', trialArgs({ model: '', mode: 'live' }, ['--stage', 'c', '--limit', '12']), api);
    expect(s.ours).toMatchObject({ questions: 6, firstSolver: { agrees: 1, doubted: 0, difficulty: 3 }, secondSolver: { disagrees: 1 }, bothDisagree: 0, onlySecondDoubts: 1, rating: { mean: 3 } });
    expect(s.doe).toMatchObject({ questions: 6, rating: { mean: 2 } });
    expect(s.ratingGap).toBe(1);
    expect(s.ruled).toEqual({ asked: 1, keyRight: 1, keyWrong: 0, ambiguous: 0, unread: 0 });
    // A solver is told nothing of where a question comes from, and the summary nothing of what it is.
    expect(seen.some((u) => /rb-hs|doe-hs|ANSWER/.test(u))).toBe(false);
    expect(JSON.stringify(s)).not.toMatch(/zorv|OURS\d|rb-hs/);
    const kept = JSON.parse(readFileSync(path.join(bank, 'rounds', 'demo', 'blind-test.json'), 'utf8')) as unknown[];
    expect(kept).toHaveLength(12);
  });

  it('audits with a wider search than the pipeline’s, by a model that had no part in the screening', async () => {
    const index = buildIndex(library.map((x) => x.question));
    const wide = auditList(record(1), index);
    const narrow = auditList(record(1, { idea: undefined, checks: {} }), index);
    // The question's own made-up words find nothing on leaves; its idea and its claim do.
    expect(wide.length).toBeGreaterThan(narrow.length);
    const text = (ids: string[]) => ids.map((id) => library.find((x) => x.question.id === id)!.question.stem).join(' ');
    expect(text(wide)).toMatch(/stomata/i);
    expect(text(narrow)).not.toMatch(/stomata/i);

    const api = standIn((user) => {
      const first = /<library>\n\[([^\]]+)\]/.exec(user)![1]!;
      return { tests: 'By rule.', closest: user.includes('thing 3?') ? [{ id: first, tests: 'x', compare: 'The same fact.', relation: 'same' }] : [] };
    });
    const args = trialArgs({ model: '', mode: 'live' }, ['--stage', 'c', '--limit', '6']);
    const { summary, repeats } = await audit('demo', LOCAL_MODEL, args, api);
    expect(summary).toMatchObject({ questions: 6, repeats: 1, relations: { new: 5, same: 1 } });
    expect(repeats.map((r) => r.record.id)).toEqual(['rb-hs-000003']);
    expect(JSON.stringify(summary)).not.toMatch(/zorv|rb-hs/);
    expect(existsSync(path.join(bank, 'rounds', 'demo', `audit-${LOCAL_MODEL}.json`))).toBe(true);
    // A second auditor is asked only about what the first flagged, and is not told so.
    let users: string[] = [];
    const other = standIn((user) => (users.push(user), { tests: 'By rule.', closest: [] }));
    const again = await audit('demo', 'claude-fable-5-2', args, other, LOCAL_MODEL);
    expect(again.summary).toMatchObject({ questions: 1, repeats: 0, onlyWhatWasFlaggedBy: LOCAL_MODEL });
    expect(users).toHaveLength(1);
    expect(users[0]).toMatch(/thing 3\?/);
    expect(users[0]).not.toMatch(/flag|repeat|audit/i);
    users = [];
    for (const kin of ['claude-opus-5-5', 'claude-sonnet-5-6', 'claude-haiku-5-5']) await expect(audit('demo', kin, args, api)).rejects.toThrow(/cannot audit/);
    await expect(blindTest('nothing', args, api)).rejects.toThrow(/no questions placed/);
  });
});
