import { describe, expect, it } from 'vitest';
import type { CoreSubject, Letter } from '../../src/core/schema';
import { answerTerms, assembleRound, doeRatings, doeReference, expectedRating, numbersIn, roundFindings, sameTerm, swapSpares, type Candidate, type Reference } from './assemble';
import { loadLabs } from './labs';
import { pairSubjects } from './plan';
import { loadProfile } from './profile';
import type { QuestionText, Slot } from './types';

const ctx = { profile: loadProfile(), labs: loadLabs() };
const q = (answer: string, more: Partial<QuestionText> = {}): QuestionText => ({ kind: 'tossup', subject: 'biology', format: 'short_answer', stem: 'What is it?', answer, accept: [], reject: [], ...more });

describe('the same answer', () => {
  it('is the same words, or one answer inside the other, but not a common word the two happen to share', () => {
    expect(sameTerm(q('LICHENS'), q('lichen'))).toBe(true);
    expect(sameTerm(q('DNA LIGASE'), q('LIGASE'))).toBe(true);
    expect(sameTerm(q('KINETIC ENERGY'), q('BINDING ENERGY'))).toBe(false);
    expect(sameTerm(q('ENERGY'), q('BINDING ENERGY'))).toBe(false);
    expect(sameTerm(q('HYDROGEN BOND'), q('COVALENT BOND'))).toBe(false);
  });
  it('is not looked for in numbers and list answers, which may come twice', () => {
    expect(sameTerm(q('12'), q('12'))).toBe(false);
    const list = q('1, 3', { stem: 'Identify all of the following three birds that swim: 1) Penguin; 2) Kiwi; 3) Auk.' });
    expect(answerTerms(list).size).toBe(0);
  });
  it('is not looked for in a direction either: two questions may well both be answered "increases"', () => {
    expect(sameTerm(q('INCREASES'), q('INCREASE'))).toBe(false);
    expect(sameTerm(q('DECREASES'), q('decreases sharply'))).toBe(false);
    expect(sameTerm(q('INCREASED PRESSURE'), q('PRESSURE'))).toBe(true);
    expect(sameTerm(q('LICHENS INCREASE'), q('LICHEN'))).toBe(true);
  });
  it('knows the numbers a calculation is given, in any order', () => {
    expect(numbersIn('A 5.0 kilogram block moves 12 meters in 3 seconds')).toBe(numbersIn('In 3 seconds, 12 meters are covered by 5.0 kilograms'));
    expect(numbersIn('A 5 kilogram block')).not.toBe(numbersIn('A 6 kilogram block'));
    expect(numbersIn('Solve 3x plus 4 for H2O')).toBe('3 4');
  });
});

const usual = { biology: 2.5, chemistry: 2.5, earth_space: 2.5, energy: 3, math: 2.5, physics: 2.5 };
const reference: Reference = { rating: { tossup: usual, bonus: usual }, stems: { tossup: 20, bonus: 24.5 } };
const LETTER: Letter[] = ['W', 'X', 'Y', 'Z'];

/** A whole round that breaks no rule: stems of the usual length, topics in pairs, ratings that average what DOE's do. */
function soundRound(): { slots: Slot[]; candidates: Candidate[] } {
  const slots: Slot[] = [];
  const candidates: Candidate[] = [];
  const seen = new Map<CoreSubject, number>();
  let mc = 0;
  pairSubjects(23).forEach((subject, i) => {
    for (const kind of ['tossup', 'bonus'] as const) {
      const n = seen.get(subject) ?? 0;
      seen.set(subject, n + 1);
      const id = `${kind === 'tossup' ? 't' : 'b'}${String(i + 1).padStart(2, '0')}`;
      const choice = kind === 'tossup' && i % 2 === 0;
      const slot: Slot = { id, level: 'HS', tier: 'late', kind, subject, form: choice ? 'multiple_choice' : 'short_answer', skill: 'recall', topic: `${subject}.topic${subject === 'energy' ? [0, 0, 1, 1, 2, 3][n] : Math.floor(n / 2)}` };
      const letter = LETTER[mc % 4]!;
      if (choice) mc += 1;
      const words = Array.from({ length: kind === 'tossup' ? 17 : 21 }, (_, w) => `w${id}x${w}`).join(' ');
      const answer = `TERM${id.toUpperCase()}`;
      const question: QuestionText = choice
        ? { kind, subject, format: 'multiple_choice', stem: `Which of ${words}?`, answer, accept: [], reject: [], answerLetter: letter, choices: Object.fromEntries(LETTER.map((l) => [l, l === letter ? answer : `OTHER${id}${l}`])) as Record<Letter, string> }
        : { kind, subject, format: 'short_answer', stem: `What is ${words}?`, answer, accept: [], reject: [] };
      slots.push(slot);
      candidates.push({ id, slot, draft: { question, level: 'HS', tier: 'late' }, rating: subject === 'energy' ? 3 : i % 4 === 0 ? 4 : 2, area: slot.topic });
    }
  });
  return { slots, candidates };
}
const spareOf = (c: Candidate, id: string, more: Partial<Candidate> = {}): Candidate => ({ ...c, id, slot: { ...c.slot, id }, draft: { ...c.draft, question: { ...c.draft.question, answer: `SPARE${id.toUpperCase()}`, ...(c.draft.question.choices ? { choices: { ...c.draft.question.choices, [c.draft.question.answerLetter!]: `SPARE${id.toUpperCase()}` } } : {}) } }, ...more });
const codes = (fs: Array<{ code: string }>) => fs.map((f) => f.code);

describe('a round', () => {
  it('that breaks no rule is left as it is', () => {
    const { slots, candidates } = soundRound();
    const spare = spareOf(candidates[0]!, 'st01');
    const r = assembleRound(slots, [...candidates, spare], [], ctx, reference);
    expect(r.findings).toEqual([]);
    expect(r.empty).toEqual([]);
    expect(r.spares.map((c) => c.id)).toEqual(['st01']);
    expect([...r.placed].every(([slot, c]) => slot === c.id)).toBe(true);
  });

  it('is held to DOE’s mean rating in its own mix of categories, to its stems, and to some hard questions', () => {
    const { slots, candidates } = soundRound();
    expect(expectedRating(candidates, reference)).toBeCloseTo((40 * 2.5 + 6 * 3) / 46, 6);
    const at = (change: (c: Candidate) => Candidate) => codes(assembleRound(slots, candidates.map(change), [], ctx, reference).findings);
    expect(at((c) => ({ ...c, rating: 2 }))).toEqual(['rating-mean', 'rating-mean', 'rating-hard']);
    expect(at((c) => ({ ...c, rating: 4 }))).toEqual(['rating-mean', 'rating-mean']);
    const long = at((c) => (c.slot.kind === 'bonus' ? { ...c, draft: { ...c.draft, question: { ...c.draft.question, stem: `${c.draft.question.stem} ${c.draft.question.stem}` } } } : c));
    expect(long).toContain('stem-median');
    // A first try of a few slots has no average worth judging.
    expect(codes(assembleRound(slots.slice(0, 8), candidates.slice(0, 8).map((c) => ({ ...c, rating: 1 })), [], ctx, reference).findings)).toEqual([]);
  });

  it('is held to DOE’s toss-ups and to its bonuses apart, so that easy bonuses hide no hard toss-ups', () => {
    const { slots, candidates } = soundRound();
    const skewed = candidates.map((c) => ({ ...c, rating: c.slot.kind === 'tossup' ? c.rating! + 1 : Math.max(1, c.rating! - 1) }));
    const { findings } = assembleRound(slots, skewed, [], ctx, reference);
    expect(findings.map((f) => f.message.split(' have ')[0])).toEqual(['The toss-ups', 'The bonuses']);
    const hard = new Set(skewed.filter((c) => c.slot.kind === 'tossup' && c.rating === 5).map((c) => c.id));
    // The slots furthest off come first, and as many are asked for as it takes: about two points of the sum each.
    expect(findings[0]!.slots!.slice(0, hard.size).every((s) => hard.has(s))).toBe(true);
    expect(hard.size).toBe(6);
    // They average 84/23 where 59/23 is expected: 0.84 past the margin, times 23 toss-ups, two points at a time.
    expect(findings[0]!).toMatchObject({ needed: 10, wanted: 'easier' });
    expect(findings[1]!.wanted).toBe('harder');
  });

  it('fills an empty slot from the spares of its category and kind, and says which stay empty', () => {
    const { slots, candidates } = soundRound();
    const lost = new Set(['t01', 'b02']);
    const spare = spareOf(candidates.find((c) => c.id === 't07')!, 'st01');
    const r = assembleRound(slots, [...candidates.filter((c) => !lost.has(c.id)), spare], [], ctx, reference);
    expect(r.placed.get('t01')!.id).toBe('st01');
    expect(r.empty.map((s) => s.id)).toEqual(['b02']);
    expect(r.spares).toEqual([]);
  });

  it('swaps in a spare where two questions share an answer, in this round or another', () => {
    const { slots, candidates } = soundRound();
    const twin = (id: string, answer: string) => candidates.map((c) => (c.id === id ? { ...c, draft: { ...c.draft, question: { ...c.draft.question, answer } } } : c));
    const spares = [spareOf(candidates.find((c) => c.id === 'b07')!, 'sb01'), spareOf(candidates.find((c) => c.id === 't02')!, 'st02')];
    // b07 has t01's answer. The only biology bonus among the spares takes its place.
    const r = assembleRound(slots, [...twin('b07', 'TERMT01'), ...spares], [], ctx, reference);
    expect(r.placed.get('b07')!.id).toBe('sb01');
    expect(r.spares.map((c) => c.id).sort()).toEqual(['b07', 'st02']);
    expect(r.findings).toEqual([]);
    // A crowded topic is the lesser fault: an answer heard twice is never kept to avoid one.
    const crowding = spareOf(candidates.find((c) => c.id === 'b13')!, 'sb02');
    const lesser = assembleRound(slots, [...twin('b07', 'TERMT01'), crowding], [], ctx, reference);
    expect(lesser.placed.get('b07')!.id).toBe('sb02');
    expect(codes(lesser.findings)).toEqual(['topic-crowded']);
    // Without a fault to mend it is left.
    expect(assembleRound(slots, [...candidates, crowding], [], ctx, reference).placed.get('b07')!.id).toBe('b07');
    // With no spare that fits, the round says which slots to fill again.
    const stuck = assembleRound(slots, twin('b07', 'TERMT01'), [], ctx, reference);
    expect(stuck.findings).toMatchObject([{ code: 'same-answer', slots: ['t01', 'b07'] }]);
    const other = assembleRound(slots, candidates, [q('TERMB03')], ctx, reference);
    expect(other.findings).toMatchObject([{ code: 'same-answer', slots: ['b03'] }]);
  });

  it('gives two rounds the spares they need between them, and never moves a question that is fixed', () => {
    const one = soundRound();
    const two = soundRound();
    const named = (r: typeof one, n: number, more: (c: Candidate) => Partial<Candidate> = () => ({})) => ({ slots: r.slots.map((s) => ({ ...s, id: `${n}${s.id}` })), placed: new Map(r.candidates.map((c) => [`${n}${c.id}`, { ...c, id: `${n}${c.id}`, slot: { ...c.slot, id: `${n}${c.id}` }, draft: { ...c.draft, question: { ...c.draft.question, answer: `R${n}${c.draft.question.answer}`, ...(c.draft.question.choices ? { choices: { ...c.draft.question.choices, [c.draft.question.answerLetter!]: `R${n}${c.draft.question.answer}` } } : {}) } }, ...more(c) }])) });
    // Both rounds have one toss-up far too hard, in the same category, and there are two easy spares for it.
    const harder = (c: Candidate) => (c.slot.kind === 'tossup' && c.slot.subject !== 'energy' ? { rating: c.id === 't01' ? 5 : 3 } : {});
    const rounds = [named(one, 1, harder), named(two, 2, harder)];
    const spares = [spareOf(one.candidates[0]!, 'st01', { rating: 1 }), spareOf(one.candidates[0]!, 'st02', { rating: 1 })];
    const findings = swapSpares(rounds, spares, [], ctx, reference);
    expect(rounds.map((r, i) => r.placed.get(`${i + 1}t01`)!.id).sort()).toEqual(['st01', 'st02']);
    expect(spares.map((c) => c.id).sort()).toEqual(['1t01', '2t01']);
    expect(findings).toHaveLength(2);
    // The same with round 1's question fixed: a person has just asked for a change to it.
    const again = [named(one, 1, (c) => ({ ...harder(c), ...(c.id === 't01' ? { fixed: true as const } : {}) })), named(two, 2, harder)];
    swapSpares(again, [spareOf(one.candidates[0]!, 'st01', { rating: 1 })], [], ctx, reference);
    expect(again[0]!.placed.get('1t01')!.id).toBe('1t01');
    expect(again[1]!.placed.get('2t01')!.id).toBe('st01');
  });

  it('keeps topics varied, methods new and DOE’s numbers out', () => {
    const { slots, candidates } = soundRound();
    const crowd = candidates.map((c) => (c.slot.subject === 'energy' ? { ...c, area: 'energy.doe-labs.materials' } : c));
    const found = assembleRound(slots, crowd, [], ctx, reference).findings;
    expect(codes(found)).toEqual(['topic-crowded', 'topic-variety']);
    expect(found[0]!.size).toBe(4);

    const math = candidates.map((c): Candidate => (c.slot.subject === 'math' ? { ...c, slot: { ...c.slot, skill: 'computation' }, template: { id: 'doe-hs-01-r01-t01', stem: 'What is 5 times 7?' }, draft: { ...c.draft, question: { ...c.draft.question, stem: c.id === 'b05' ? c.draft.question.stem.replace('What is', 'What is 7 times 5 for') : c.draft.question.stem } } } : c));
    expect(codes(assembleRound(slots, math, [], ctx, reference).findings)).toEqual(expect.arrayContaining(['doe-numbers', 'template-share']));
  });
});

describe('DOE’s own figures', () => {
  it('come from the rater’s trial on DOE’s questions, and are missing for a rater that has not had it', () => {
    const r = doeReference('HS', 'late', 'claude-opus-5-6', ctx.profile)!;
    expect(r.stems).toEqual({ tossup: 20, bonus: 24.5 });
    // Its trial on the DOE sample and the controls of the second pilot's blind test, no question twice.
    const rated = doeRatings('HS', 'late', 'claude-opus-5-6');
    expect(rated.length).toBeGreaterThanOrEqual(176);
    expect(new Set(rated.map((x) => x.id)).size).toBe(rated.length);
    // DOE's late toss-ups are easier than its late bonuses, which is why each kind is held to its own.
    const { candidates } = soundRound();
    const of = (kind: 'tossup' | 'bonus') => expectedRating(candidates.filter((c) => c.slot.kind === kind), r);
    expect(of('tossup')).toBeCloseTo(2.39, 1);
    expect(of('bonus')).toBeCloseTo(2.62, 1);
    expect(doeReference('HS', 'late', 'some-model', ctx.profile)).toBeNull();
  });
  it('are not needed for the rules that compare a round with itself', () => {
    const { slots, candidates } = soundRound();
    expect(roundFindings(new Map(slots.map((s, i) => [s.id, candidates[i]!])), [], ctx, null)).toEqual([]);
  });
});
