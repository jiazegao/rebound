import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { Question } from '../../../src/core/schema';
import type { LibraryQuestion } from '../library';
import { KeyError, type ModelApi } from '../llm';
import { standIn } from '../trials/standin';
import { considerate, progress, runPatiently, solveRequests, toAsk, unaskable, wantedElsewhere } from './pass';

const dir = mkdtempSync(path.join(tmpdir(), 'rebound-doe-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const question = (id: string, stem: string, more: Partial<Question> = {}): Question => ({ id, number: 1, kind: 'tossup', subject: 'physics', sourceCategory: 'PHYSICS', format: 'short_answer', stem, answer: 'WATTS', accept: [], reject: [], answerRaw: 'WATTS', source: { provider: 'doe', setId: 's', roundId: 'r', credit: '' }, ...more });
const printed = (q: Question, level: 'HS' | 'MS', year?: number): LibraryQuestion => ({ question: q, level, setId: 's', roundId: 'r', round: 1, ...(year ? { year } : {}) });
const solved = { answer: 'watts', letter: '', confidence: 5, otherAnswers: [], problems: [], remarks: [], seconds: 2, difficulty: 1 };

describe('what the first pass asks', () => {
  it('asks high school first and the newest sets first, and a wording printed twice only once', () => {
    const { asked, left } = toAsk([
      printed(question('ms-new', 'What is the unit of power?'), 'MS', 2022),
      printed(question('hs-old', 'What is the unit of  Power?'), 'HS', 2008),
      printed(question('hs-new', 'What is the unit of force?'), 'HS', 2022),
      printed(question('hs-none', 'What is the unit of work?'), 'HS'),
    ]);
    expect(asked.map((a) => a.id)).toEqual(['hs-new', 'hs-old', 'hs-none']);
    expect(asked[1]!.printed.map((x) => x.question.id)).toEqual(['hs-old', 'ms-new']);
    expect(left).toEqual([]);
  });

  it('keeps apart two questions that differ in a sign or in their choices', () => {
    const mc = (id: string, last: string) => question(id, 'Which is largest?', { format: 'multiple_choice', choices: { W: '1', X: '2', Y: '3', Z: last }, answerLetter: 'Z', answer: last });
    const { asked } = toAsk([printed(question('a', 'What is 3 + 2?'), 'HS'), printed(question('b', 'What is 3 – 2?'), 'HS'), printed(mc('c', '4'), 'HS'), printed(mc('d', '5'), 'HS')]);
    expect(asked).toHaveLength(4);
  });

  it('leaves out only what words cannot carry', () => {
    expect(unaskable(question('a', 'A convex mirror forms what kind of image?'))).toBeNull();
    expect(unaskable(question('a', ' '))).toMatch(/text/);
    expect(unaskable(question('a', 'Which?', { answer: '' }))).toMatch(/answer/);
    expect(unaskable(question('a', 'Which?', { format: 'multiple_choice', choices: { W: 'a', X: 'b', Y: '', Z: 'd' }, answerLetter: 'W' }))).toMatch(/choice/);
    expect(unaskable(question('a', 'What is shown?', { visual: true }))).toMatch(/picture/);
  });
});

describe('sharing the computer', () => {
  it('waits while a game is running, and not when there is no such file', async () => {
    const file = path.join(dir, 'state.json');
    writeFileSync(file, '{"mode":"game"}');
    expect(wantedElsewhere(file)).toBe(true);
    writeFileSync(file, '{"mode":"idle"}');
    expect(wantedElsewhere(file)).toBe(false);
    expect(wantedElsewhere(path.join(dir, 'none.json'))).toBe(false);
    let looks = 0;
    const lines: string[] = [];
    const api = considerate(standIn(() => solved), { busy: () => ++looks < 4, look: 1, log: (l) => lines.push(l) });
    await api.create({ model: 'm', max_tokens: 10, system: [{ type: 'text', text: 's' }], messages: [{ role: 'user', content: 'q' }] });
    expect(looks).toBe(4);
    expect(lines).toEqual(['Paused: the computer is wanted for something else.', 'Going on.']);
  });

  it('goes on after the model was switched off, without asking anything twice', async () => {
    const requests = solveRequests(toAsk(['a', 'b', 'c'].map((id) => printed(question(id, `What is the unit of ${id}?`), 'HS'))).asked);
    const base = standIn(() => solved);
    let calls = 0;
    const api: ModelApi = { ...base, create: async (p) => { if (++calls === 2) throw new KeyError('Not answering.'); return base.create(p); } };
    const lines: string[] = [];
    const replies = await runPatiently(path.join(dir, 'run'), requests, api, { retry: 1, busy: () => false, log: (l) => lines.push(l) });
    expect([...replies.keys()]).toEqual(['a', 'b', 'c']);
    expect(calls).toBe(4);
    expect(lines.some((l) => l.startsWith('Not answering.'))).toBe(true);
    expect(readFileSync(path.join(dir, 'run', 'replies.jsonl'), 'utf8').trim().split('\n')).toHaveLength(3);
    expect(progress(requests, replies)).toMatchObject({ of: 3, answered: 3, failed: 0, hoursLeft: 0 });
  });
});
