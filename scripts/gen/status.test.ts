import { describe, expect, it } from 'vitest';
import { questionHash } from './hash';
import { LOCAL_MODEL } from './llm';
import { bankState, keyState, newsState, pageOf, repositoryOf, runState, solverState } from './status';
import type { BankRecord, CheckResult, NewsItem, QuestionText, Slot } from './types';

const answers = (body: unknown, status = 200) => (async () => ({ status, json: async () => body })) as unknown as typeof fetch;
const silent = (async () => {
  throw new Error('fetch failed');
}) as unknown as typeof fetch;

describe('whether a round can be made', () => {
  it('needs the second solver up, with the model it was measured with', async () => {
    expect(await solverState(answers({ data: [{ id: LOCAL_MODEL, status: { value: 'loaded' } }] }), 'http://x')).toMatchObject({ ok: true });
    expect((await solverState(answers({ data: [{ id: 'another-model' }] }), 'http://x')).text).toContain('has another-model loaded');
    expect((await solverState(silent, 'http://x')).text).toContain('nothing answers at http://x');
  });

  it('needs a key, and says nothing of what it is', () => {
    expect(keyState('REBOUND_ANTHROPIC_API_KEY')).toEqual({ what: 'API key', ok: true, text: 'set (REBOUND_ANTHROPIC_API_KEY)' });
    expect(keyState(null).ok).toBe(false);
  });

  it('needs lab news for a round’s Energy questions', () => {
    const items = (n: number, labs: number, areas = labs) => Array.from({ length: n }, (_, i) => ({ id: `x${i}`, lab: `Lab ${i % labs}`, area: `area-${i % areas}`, date: '2026-12-01', url: '', title: '', summary: '' })) as NewsItem[];
    expect(newsState(items(40, 9))).toMatchObject({ ok: true, text: '40 items open, enough for about 4 rounds' });
    expect(newsState(items(9, 9)).text).toContain('1 round');
    expect(newsState(items(8, 8))).toMatchObject({ ok: false, text: expect.stringContaining('gen:news') });
    // Plenty of them, and none that a third Energy question could take.
    expect(newsState(items(40, 1))).toMatchObject({ ok: false, text: expect.stringMatching(/^40 items open, but from too few labs or areas/) });
    expect(newsState(items(40, 9, 2)).ok).toBe(false);
  });
});

describe('the bank’s repository', () => {
  const git = (changed: string, ahead: string, remote = 'https://github.com/someone/questions.git') => (...args: string[]) => (args[0] === 'remote' ? `${remote}\n` : args[0] === 'status' ? changed : ahead);
  it('is found in its remote’s address', () => {
    expect(repositoryOf('https://github.com/someone/questions.git\n')).toBe('someone/questions');
    expect(repositoryOf('git@github.com:someone/my.questions.git')).toBe('someone/my.questions');
    expect(repositoryOf('https://example.org/x.git')).toBeNull();
  });
  it('is private when GitHub tells a stranger there is no such thing, and a public one stops everything', async () => {
    expect(await bankState(git('', '0'), answers({}, 404))).toMatchObject({ ok: true, text: 'saved and pushed; its repository is private' });
    expect(await bankState(git(' M a\n?? b\n', '0'), answers({}, 200))).toMatchObject({ ok: false, text: expect.stringMatching(/PUBLIC.*2 files not committed/) });
    expect((await bankState(git('', '3'), answers({}, 403))).text).toMatch(/^3 commits not pushed\. .*not known/);
    expect((await bankState(git('', '0'), silent)).text).toContain('cannot be reached');
  });
  it('may be missing, which is said', async () => {
    expect((await bankState(() => { throw new Error('no repository'); }, silent)).text).toContain('on this computer only');
  });
});

describe('what a run waits for', () => {
  const plan = { name: 'week', rounds: [{ round: 1, slots: [{ id: '1t01' }, { id: '1b01' }] as Slot[], spares: [] }] };
  const question = (stem: string): QuestionText => ({ kind: 'tossup', subject: 'biology', format: 'short_answer', stem, answer: 'X', accept: [], reject: [] });
  const record = (id: string, slot: string | null, decision?: 'approved' | 'change' | 'unsure' | 'rejected', passed = true): BankRecord => {
    const q = question(`What is ${id}?`);
    const check: CheckResult = { passed, at: '', by: 'code', textHash: questionHash(q) };
    return {
      id, rev: 1, level: 'HS', question: q, sources: [], released: [], made: { run: 'week', at: '', by: 'm' },
      status: decision === 'rejected' ? 'rejected' : slot ? (decision === 'approved' ? 'approved' : 'placed') : 'spare',
      checks: { style: check, original: check, solve: check, 'solve-2': check, source: check },
      ...(slot ? { place: { round: 'week-1', slot } } : {}),
      ...(decision ? { review: { by: 'A reader', at: '', decision } } : {}),
    };
  };
  const next = (...records: BankRecord[]) => runState(plan, records, 1, 'review-2.html').next;

  it('has the limit it was given, or the usual ten dollars', () => {
    expect(runState(plan, [], 1).limit).toBe(10);
    expect(runState({ ...plan, limit: 6 }, [], 1).limit).toBe(6);
  });

  it('is said in one next step', () => {
    expect(next()).toContain('round.ts --name week goes on');
    expect(next(record('a', 't01'), record('b', 'b01', 'approved'))).toBe('a person reads rounds/week/review-2.html');
    expect(next(record('a', 't01', 'unsure'), record('b', 'b01', 'approved'))).toContain('a person reads');
    expect(next(record('a', 't01', 'change'), record('b', 'b01'))).toBe('npm run gen:revise -- --name week');
    // A place whose question was rejected is empty, and revise.ts fills it.
    expect(next(record('a', 't01', 'rejected'), record('b', 'b01', 'approved'))).toBe('npm run gen:revise -- --name week');
    expect(next(record('a', 't01', 'approved'), record('b', 'b01', 'approved'))).toBe('ready to play');
    expect(next(record('a', 't01', 'approved', false), record('b', 'b01', 'approved'))).toContain('1 approved questions are stopped by a check');
  });

  it('is counted, spares apart, and another run’s questions left out', () => {
    const other = { ...record('z', 't01', 'approved'), place: { round: 'week-2-1', slot: 't01' }, made: { run: 'week-2', at: '', by: 'm' } };
    expect(runState(plan, [record('a', 't01', 'approved'), record('b', 'b01'), record('c', null), other], 2.5)).toMatchObject({ slots: 2, approved: 1, toRead: 1, sparesToRead: 1, toRevise: 0, spent: 2.5, limit: 10 });
  });

  it('names the latest page', () => {
    expect(pageOf(['review.html', 'review-2.html', 'review-10.html', 'week-1.nsb.json'])).toBe('review-10.html');
    expect(pageOf(['review.html'])).toBe('review.html');
    expect(pageOf([])).toBe('review.html');
  });
});
