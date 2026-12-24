import { describe, expect, it } from 'vitest';
import type { Question } from '../../../src/core/schema';
import type { LibraryQuestion } from '../library';
import type { ModelReply } from '../llm';
import type { Match } from '../steps/match';
import { disputesIn, matcherRequests, printedTwoWays, solvedSoFar } from './disputes';
import { toAsk } from './pass';

const question = (id: string, stem: string, more: Partial<Question> = {}): Question => ({ id, number: 1, kind: 'tossup', subject: 'physics', sourceCategory: 'PHYSICS', format: 'short_answer', stem, answer: 'WATT', accept: [], reject: [], answerRaw: 'WATT', source: { provider: 'doe', setId: 's', roundId: 'r', credit: '' }, ...more });
const printed = (q: Question): LibraryQuestion => ({ question: q, level: 'HS', setId: 's', roundId: 'r', round: 1, year: 2014 });
const reply = (id: string, more: Record<string, unknown> = {}) => [id, { id, outcome: 'ok', json: { answer: 'watt', letter: '', confidence: 5, otherAnswers: [], problems: [], remarks: [], seconds: 2, difficulty: 1, ...more } } as unknown as ModelReply] as const;
const run = (qs: Question[], replies: ReadonlyArray<readonly [string, ModelReply]>, matches: Array<[string, Match['verdict']]> = []) => {
  const solved = solvedSoFar(toAsk(qs.map(printed)).asked, new Map(replies));
  return { solved, disputes: disputesIn(solved, new Map(matches.map(([id, verdict]) => [id, { verdict, why: '' }]))) };
};

describe('which keys are disputed', () => {
  it('counts another answer only when the matcher too finds it different', () => {
    const qs = ['a', 'b', 'c'].map((id) => question(id, `What unit is ${id}?`));
    const replies = [reply('a'), reply('b', { answer: 'joules per second' }), reply('c', { answer: 'volt', confidence: 3 })];
    expect(matcherRequests(run(qs, replies).solved, 'm').map((r) => r.id)).toEqual(['m-b', 'm-c']);
    const { disputes } = run(qs, replies, [['m-b', 'accept'], ['m-c', 'reject']]);
    expect(disputes).toHaveLength(1);
    expect(disputes[0]).toMatchObject({ group: 'answer', said: 'volt', confidence: 3, case: { id: 'c', year: 2014, findings: ['A solver who saw only the question answered volt, with confidence 3 of 5.'] } });
  });

  it('sets a false statement before a loose reading, and leaves the time out', () => {
    const qs = ['a', 'b', 'c'].map((id) => question(id, `What unit is ${id}?`));
    const { disputes } = run(qs, [
      reply('a', { problems: [{ kind: 'ambiguous', note: 'Two readings.' }] }),
      reply('b', { problems: [{ kind: 'factual', note: 'No such unit.' }] }),
      reply('c', { problems: [{ kind: 'too-slow', note: 'Long.' }], seconds: 90 }),
    ]);
    expect(disputes.map((d) => [d.case.id, d.group])).toEqual([['b', 'fault'], ['a', 'second']]);
  });

  it('holds one answer against every key DOE printed for the wording', () => {
    const qs = [question('a', 'What unit?'), question('b', 'What unit?', { answer: 'JOULE', answerRaw: 'JOULE' })];
    const { solved, disputes } = run(qs, [reply('a')], [['m-b', 'reject']]);
    expect(solved).toHaveLength(2);
    expect(disputes.map((d) => d.case.id)).toEqual(['b']);
    expect(printedTwoWays(toAsk(qs.map(printed)).asked)).toEqual([[{ id: 'a', key: 'WATT' }, { id: 'b', key: 'JOULE' }]]);
  });

  it('takes a choice by its letter, with no matcher', () => {
    const q = question('a', 'Which unit?', { format: 'multiple_choice', choices: { W: 'watt', X: 'volt', Y: 'ohm', Z: 'mole' }, answerLetter: 'X', answer: 'VOLT', answerRaw: 'X) VOLT' });
    const { solved, disputes } = run([q], [reply('a', { letter: 'W' })]);
    expect(matcherRequests(solved, 'm')).toEqual([]);
    expect(disputes[0]).toMatchObject({ group: 'answer', said: 'W) watt' });
  });
});
