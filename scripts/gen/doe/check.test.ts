import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { Question } from '../../../src/core/schema';
import { loadLabs } from '../labs';
import type { LibraryQuestion } from '../library';
import { loadSources } from '../sources';
import { standIn } from '../trials/standin';
import { checkLevel, standingOf, type Tools } from './check';
import type { Look, Ruling, Told } from './look';
import { toAsk } from './pass';

const dir = mkdtempSync(path.join(tmpdir(), 'rebound-check-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const printed = (id: string, stem: string, answer: string): LibraryQuestion => ({ question: { id, number: 1, kind: 'tossup', subject: 'physics', sourceCategory: 'PHYSICS', format: 'short_answer', stem, answer, accept: [], reject: [], answerRaw: `${answer} (AS PRINTED)`, source: { provider: 'doe', setId: 's', roundId: 'r', credit: '' } } as Question, level: 'HS', setId: 's', roundId: 'r', round: 1, year: 2014 });
const WIKI = 'https://en.wikipedia.org/wiki/Unit';
const ruled = (ruling: Ruling): Told => ({ text: `Because.\n{"ruling": "${ruling}", "answer": "WATTS", "reason": "Because.", "evidence": [{"url": "${WIKI}", "says": "so"}]}`, queries: ['unit'], pages: [{ url: WIKI, title: 'Unit', extract: 'so' }], tools: ['look_up'], session: '' });

/** What the made-up solver says to each stem: quickly, and with care. */
const SAYS: Record<string, [string, string]> = {
  'What unit is right?': ['watts', 'never asked with care'],
  'What unit did it slip on?': ['volts', 'watts'],
  'What unit is wrong in the key?': ['watts', 'watts'],
  'What unit does it insist on?': ['ohms', 'ohms'],
  'What unit is said another way?': ['joules per second', 'never asked with care'],
};

const questions = [
  printed('right', 'What unit is right?', 'WATTS'),
  printed('slip', 'What unit did it slip on?', 'WATTS'),
  printed('wrong', 'What unit is wrong in the key?', 'JOULES'),
  printed('insists', 'What unit does it insist on?', 'WATTS'),
  printed('other-words', 'What unit is said another way?', 'WATTS'),
];

function made(): { tools: Tools; asked: string[]; looked: string[] } {
  const asked: string[] = [];
  const looked: string[] = [];
  const stemOf = (text: string) => Object.keys(SAYS).find((s) => text.includes(s))!;
  const api = standIn((user, system, params) => {
    if (system.startsWith('You help judge answers')) return { compare: 'Compared.', verdict: user.includes('joules per second') ? 'accept' : 'reject' };
    const care = params.output_config?.effort === 'high';
    asked.push(`${care ? 'careful' : 'quick'}: ${stemOf(user)}`);
    return { answer: SAYS[stemOf(user)]![care ? 1 : 0], letter: '', confidence: 4, otherAnswers: [], problems: [], remarks: [], seconds: 2, difficulty: 1 };
  });
  const ask = async (_system: string, user: string) => {
    looked.push(stemOf(user));
    return ruled(user.includes('JOULES') ? 'key wrong' : 'key right');
  };
  return { tools: { api, ask, way: 'wiki', lists: loadSources(), labs: loadLabs(), dir, patience: { busy: () => false, retry: 1 } }, asked, looked };
}

describe('the whole check of a level', () => {
  it('asks again with care only where a quick answer is not the key, looks at what stays disputed, and twice at what it doubts', async () => {
    const { tools, asked, looked } = made();
    const result = await checkLevel(toAsk(questions).asked, tools);
    expect(asked.filter((a) => a.startsWith('quick'))).toHaveLength(5);
    expect(asked.filter((a) => a.startsWith('careful')).sort()).toEqual(['careful: What unit did it slip on?', 'careful: What unit does it insist on?', 'careful: What unit is wrong in the key?']);
    expect(looked.sort()).toEqual(['What unit does it insist on?', 'What unit is wrong in the key?', 'What unit is wrong in the key?']);
    expect(result).toMatchObject({ wordings: 5, answeredWithCare: 3, unsolved: [], disputes: { answer: 2, fault: 0, second: 0 }, standings: { 'wrong twice': 1, 'wrong once': 0 } });
    expect(result.found).toMatchObject([{ id: 'wrong', year: 2014, standing: 'wrong twice', key: 'JOULES (AS PRINTED)', said: 'watts', looks: [{ ruling: 'key wrong', evidence: [{ url: WIKI }] }, { ruling: 'key wrong' }] }]);
  });

  it('asks nothing twice when it is run again', async () => {
    const { tools, asked, looked } = made();
    const result = await checkLevel(toAsk(questions).asked, tools);
    expect(asked).toEqual([]);
    expect(looked).toEqual([]);
    expect(result.found.map((f) => f.id)).toEqual(['wrong']);
  });

  it('weighs two rulings together', () => {
    const look = (ruling: Ruling): Look => ({ ruling, answer: '', reason: '', evidence: [] });
    expect(standingOf([look('key wrong'), look('key wrong')])).toBe('wrong twice');
    expect(standingOf([look('key wrong'), look('key right')])).toBe('wrong once');
    expect(standingOf([look('ambiguous'), look('key right')])).toBe('ambiguous');
    expect(standingOf([look('out of date'), look('ambiguous')])).toBe('out of date');
    expect(standingOf([null, look('key right')])).toBe('unsettled');
    expect(standingOf([look('key right'), look('key right')])).toBeNull();
  });
});
