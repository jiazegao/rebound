import { describe, expect, it } from 'vitest';
import { DOE_KEY_CORRECTIONS } from '../../../src/core/importers/doeKeys';
import type { Question, Subject } from '../../../src/core/schema';
import type { LibraryQuestion } from '../library';
import { loadSources } from '../sources';
import { seeded } from '../trials/common';
import { choose, count, cut, named, printedKey, readRulings, withControls, type Doubt } from './agents';
import type { Found, Standing } from './check';
import { locate, type Piece } from './pictures';

const question = (id: string, stem: string, answer: string, more: Partial<Question> = {}): Question => ({ id, number: 1, kind: 'tossup', subject: 'physics', sourceCategory: 'PHYSICS', format: 'short_answer', stem, answer, accept: [], reject: [], source: { provider: 'doe', setId: 's', roundId: 'r', credit: '' }, ...more }) as Question;
const shelf = (...qs: Question[]) => new Map<string, LibraryQuestion>(qs.map((q) => [q.id, { question: q, level: 'HS', setId: 's', roundId: 'r', round: 1 }]));
const found = (id: string, standing: Standing): Found => ({ id, level: 'HS', standing, key: '', said: `not ${id}`, confidence: 4, group: 'answer', looks: [] });

describe('the keys agents are asked about', () => {
  const library = shelf(question('a', 'What is it?', 'IRON'), question('b', 'What is it?', 'IRON'), question('c', 'What is it?', 'GOLD'), question('d', 'How many?', '4'), question('e', 'How long?', '5'));
  const all = [found('a', 'wrong once'), found('b', 'wrong once'), found('c', 'wrong once'), found('d', 'ambiguous'), found('e', 'unsettled')];

  it('are those of the standings asked for, and others by name, each question once', () => {
    expect(choose(all, library, { standings: ['wrong once'], also: named('e') })).toEqual({
      // The same words with another key are another question: DOE has printed one two ways.
      real: [{ id: 'a', said: 'not a' }, { id: 'c', said: 'not c' }, { id: 'e', said: 'not e' }],
      twins: { b: 'a' },
    });
  });

  it('can be one that only somebody else disputes, with what they answer', () => {
    expect(named('e; f = 7 = VII ;')).toEqual([{ id: 'e' }, { id: 'f', said: '7 = VII' }]);
    const more = new Map([...library, ...shelf(question('f', 'How far?', '6'))]);
    expect(choose(all, more, { standings: [], also: named('e; f=7') }).real).toEqual([{ id: 'e', said: 'not e' }, { id: 'f', said: '7' }]);
    expect(() => choose(all, more, { standings: [], also: named('f') })).toThrow('say what is answered instead (id=answer): f.');
  });

  it('are not those agents have ruled on, nor those Rebound has corrected', () => {
    expect(choose(all, library, { standings: ['wrong once'], done: ['a'] })).toEqual({ real: [{ id: 'c', said: 'not c' }], twins: { b: 'a' } });
    const corrected = DOE_KEY_CORRECTIONS[0]!.id;
    expect(choose([found(corrected, 'wrong once')], shelf(question(corrected, 'Which scale?', 'MESOSCALE')), { standings: ['wrong once'] }).real).toEqual([]);
  });

  it('are shown with the key DOE printed, not with the one Rebound put in its place', () => {
    expect(printedKey(question('x', 'Which cells?', 'MERCURY-OXIDE CELLS', { answerLetter: 'X', answerRaw: 'W) MERCURY-OXIDE CELLS' }))).toBe('W) MERCURY-OXIDE CELLS');
    expect(printedKey(question('x', 'Which cells?', 'ZINC', { answerLetter: 'Y' }))).toBe('Y) ZINC');
  });
});

describe('batches', () => {
  const subjects: Record<string, Subject> = { m1: 'math', m2: 'math', m3: 'math', p1: 'physics', p2: 'physics', upM: 'math', upP: 'physics', bad: 'biology' };
  const of = (id: string) => subjects[id]!;
  const d = (id: string): Doubt => ({ id, said: '' });

  it('hold every key once, sorted by subject and nearly the same number each', () => {
    expect(cut(['p2', 'm3', 'm1', 'p1', 'm2'].map(d), 2, of).map((b) => b.map((x) => x.id))).toEqual([['m1', 'm2', 'm3'], ['p1', 'p2']]);
    expect(cut(['m1'].map(d), 3, of)).toEqual([[d('m1')]]);
  });

  it('each get a key of known standing, in no telling place', () => {
    const cutUp = cut(['m1', 'm2', 'm3', 'p1', 'p2'].map(d), 2, of);
    const { batches, controls, misprints } = withControls(cutUp, [d('upP'), d('upM')], [d('bad')], of, seeded(3));
    expect(controls).toEqual(['upM', 'bad']);
    expect(misprints).toEqual(['bad']);
    expect(batches.map((b) => b.length)).toEqual([4, 3]);
    expect(new Set(batches.flat().map((x) => x.id))).toEqual(new Set(['m1', 'm2', 'm3', 'p1', 'p2', 'upM', 'bad']));
    // With nothing of known standing left, a batch goes without.
    expect(withControls(cutUp, [], [], of, seeded(3)).batches.map((b) => b.length)).toEqual([3, 2]);
  });
});

describe('an agent’s rulings', () => {
  const line = (id: string, more: object = {}) => JSON.stringify({ id, ruling: 'key right', right: 'IRON', confidence: 5, reason: 'It is.', print: 'same', ...more });

  it('are read in the order they were asked, with everything that breaks the brief', () => {
    const text = [line('b', { ruling: 'key wrong', sources: [{ url: 'https://en.wikipedia.org/wiki/Iron', says: 'so' }] }), '', 'not json', line('a', { sources: [{ url: 'https://scibowl.live/q', says: 'the key' }], print: 'a root sign is missing' }), line('z')].join('\n');
    const { rulings, trouble } = readRulings(text, ['a', 'b', 'c'], loadSources());
    expect(rulings.map((r) => r.id)).toEqual(['a', 'b']);
    expect(trouble).toEqual(['a line is not JSON: not json', 'a cites https://scibowl.live/q', 'a is printed otherwise: a root sign is missing', 'z was not asked about', 'c has no ruling']);
    expect(count(rulings)).toBe('1 key right, 1 key wrong');
    expect(count([])).toBe('none');
  });

  it('may not be given twice, or in words of its own', () => {
    expect(readRulings([line('a'), line('a', { ruling: 'fine' })].join('\n'), ['a'], loadSources()).trouble).toEqual(['a is ruled on twice', 'a: "fine" is no ruling']);
  });
});

describe('a question’s place in its PDF', () => {
  const page = (n: number, ...texts: string[]): Piece[] => texts.map((text, i) => ({ page: n, y: 700 - 20 * i, text }));
  const pieces = [...page(1, 'TOSS-UP', '1) Physics Short Answer Which of these', 'metals is the most dense?', 'ANSWER: OSMIUM'), ...page(2, '2) Physics Short Answer What unit [YOO-nit] of power is named', 'after a Scottish engineer?', 'ANSWER: WATT')];

  it('runs from its first words to its answer line', () => {
    expect(locate(pieces, { stem: 'What unit [YOO-nit] of power is named after a Scottish engineer?', answer: 'WATT' })).toEqual({ first: pieces[4], answer: pieces[6], answerSeen: true });
    // The answer beside it is not the one we have: somebody should look.
    expect(locate(pieces, { stem: 'Which of these metals is the most dense?', answer: 'LEAD' })).toMatchObject({ first: pieces[1], answer: pieces[3], answerSeen: false });
  });

  it('ends at the line that opens with ANSWER, not at the word in the question', () => {
    const sum = [...page(1, 'In long division, answers are often expressed as a', 'quotient and a remainder. Name another form.', 'ANSWER: DECIMAL'), ...page(2, 'What is 2 + 2?', 'ANSWER: 4')];
    expect(locate(sum, { stem: 'In long division, answers are often expressed as a quotient and a remainder. Name another form.', answer: 'DECIMAL' })).toEqual({ first: sum[0], answer: sum[2], answerSeen: true });
  });

  it('is found by a later stretch when its first words were read otherwise, and not found when nothing fits', () => {
    expect(locate(pieces, { stem: 'Wich unit of power is named after a Scottish engineer?', answer: 'WATT' })?.first).toBe(pieces[4]);
    expect(locate(pieces, { stem: 'How far is the Moon from the center of the Earth?', answer: '384,000' })).toBeNull();
  });
});
