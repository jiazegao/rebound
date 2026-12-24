import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { judgeAnswer } from '../judge/judge';
import type { LibraryIndex, Question, QuestionSet, Round } from '../schema';
import { applyDoeKeyCorrections, DOE_KEY_CORRECTIONS, type DoeKeyCorrection } from './doeKeys';

const question = (over: Partial<Question>): Question => ({
  id: 'doe-hs-99-r01-t01',
  kind: 'tossup',
  number: 1,
  subject: 'chemistry',
  sourceCategory: 'CHEMISTRY',
  format: 'short_answer',
  stem: 'What is the pH of the solution?',
  answer: '3.2',
  accept: [],
  reject: [],
  answerRaw: '3.2',
  source: { provider: 'doe', setId: 'doe-hs-99', roundId: 'doe-hs-99-r01', credit: 'DOE' },
  ...over,
});
const roundOf = (q: Question) => ({ id: 'doe-hs-99-r01', order: 1, label: 'Round 1', pairs: [{ tossup: q }] }) as unknown as Round;
const correction = (over: Partial<DoeKeyCorrection>): DoeKeyCorrection => ({ id: 'doe-hs-99-r01-t01', printed: '3.2', why: 'pH = pKa.', checked: '2026-12-24', ...over });

describe('answers DOE gets wrong', () => {
  it('replaces a short answer, its printed line and the notes that explained the old one', () => {
    const q = question({ answer: '114', answerRaw: '114 (ACCEPT: ABOUT 114) (Solution: 3.26 × 35 = 114)', accept: ['ABOUT 114'], notes: ['Solution: 3.26 × 35 = 114', 'read slowly'] });
    expect(applyDoeKeyCorrections(roundOf(q), [correction({ printed: q.answerRaw, answer: '114,100', accept: ['114,155'], keepNotes: ['read slowly'], why: 'The question asks for years.' })])).toEqual([q.id]);
    expect(q).toMatchObject({ answer: '114,100', accept: ['114,155'], answerRaw: '114,100 (ACCEPT: 114,155)', flags: ['answer-corrected'] });
    expect(q.notes).toEqual(['read slowly', 'Corrected by Rebound after an AI check. DOE’s key says 114. The question asks for years.']);
  });

  it('points a multiple choice answer at the right choice, in DOE’s capitals', () => {
    const q = question({ format: 'multiple_choice', choices: { W: 'Dry', X: 'Wet', Y: 'Primary [PRY-mair-ee] cells of x²', Z: 'Secondary' }, answer: 'DRY', answerLetter: 'W', answerRaw: 'W) DRY', flags: ['type-mismatch'] });
    applyDoeKeyCorrections(roundOf(q), [correction({ printed: 'W) DRY', answerLetter: 'Y' })]);
    expect(q).toMatchObject({ answerLetter: 'Y', answer: 'PRIMARY CELLS OF x²', answerRaw: 'Y) PRIMARY CELLS OF x²', flags: ['type-mismatch', 'answer-corrected'] });
    expect(q.notes).toEqual(['Corrected by Rebound after an AI check. DOE’s key says W) DRY. pH = pKa.']);
  });

  it('keeps DOE’s answer where none is clearly right, and says that it is doubtful', () => {
    const q = question({ notes: ['kept'] });
    applyDoeKeyCorrections(roundOf(q), [correction({ why: 'None of them is.' })]);
    expect(q).toMatchObject({ answer: '3.2', answerRaw: '3.2', flags: ['answer-doubtful'], notes: ['kept', 'An AI check found DOE’s answer doubtful. None of them is.'] });
  });

  it('keeps DOE’s answer where time has overtaken it, and says what holds today', () => {
    const q = question({ stem: 'What makes the most electricity?', answer: 'COAL', answerRaw: 'COAL' });
    const now = correction({ printed: 'COAL', outdated: true, why: 'Natural gas has led since 2016.' });
    applyDoeKeyCorrections(roundOf(q), [now]);
    expect(q).toMatchObject({ answer: 'COAL', answerRaw: 'COAL', flags: ['answer-outdated'], notes: ['DOE’s answer was right when it was printed, but an AI check found it out of date. Natural gas has led since 2016.'] });
    expect(judgeAnswer(q, 'coal').verdict).toBe('correct');
    expect(() => applyDoeKeyCorrections(roundOf(question({})), [correction({ outdated: true, answer: '4.2' })])).toThrow(/only out of date stays/);
  });

  it('refuses a correction written for another answer', () => {
    expect(() => applyDoeKeyCorrections(roundOf(question({ answerRaw: '4.1' })), [correction({ answer: '4.2' })])).toThrow(/no longer fits/);
    expect(() => applyDoeKeyCorrections(roundOf(question({})), [correction({ answerLetter: 'X' })])).toThrow(/no longer fits/);
  });
});

const dir = join(process.cwd(), 'public/data/doe');
const read = <T,>(file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as T;

describe.skipIf(!existsSync(join(dir, 'index.json')))('the corrected answers in the library', () => {
  const wanted = new Map(DOE_KEY_CORRECTIONS.map((c) => [c.id, c]));
  const found = new Map<string, Question>();
  for (const s of read<LibraryIndex>('index.json').sets) {
    if (!DOE_KEY_CORRECTIONS.some((c) => c.id.startsWith(`${s.id}-`))) continue;
    for (const r of read<QuestionSet>(s.file).rounds) for (const p of r.pairs) for (const q of [p.tossup, p.bonus]) if (q && wanted.has(q.id)) found.set(q.id, q);
  }

  it('lists each question once, and the library has them all', () => {
    expect(wanted.size).toBe(DOE_KEY_CORRECTIONS.length);
    for (const c of DOE_KEY_CORRECTIONS) {
      const q = found.get(c.id);
      expect(q, c.id).toBeDefined();
      expect(q!.flags, c.id).toContain(c.answerLetter || c.answer ? 'answer-corrected' : c.outdated ? 'answer-outdated' : 'answer-doubtful');
      expect(q!.notes?.at(-1), c.id).toContain(c.why);
    }
  });

  it('marks the new answers right and DOE’s wrong, and DOE’s right where they stay', () => {
    for (const c of DOE_KEY_CORRECTIONS) {
      const q = found.get(c.id)!;
      const verdict = (said: string) => judgeAnswer(q, said).verdict;
      if (c.answerLetter) {
        expect(verdict(c.answerLetter), c.id).toBe('correct');
        expect(verdict(c.printed.slice(0, 1)), `${c.id}: DOE's ${c.printed}`).toBe('incorrect');
      } else if (c.answer) {
        for (const said of [c.answer, ...(c.accept ?? [])]) expect(verdict(said), `${c.id}: ${said}`).toBe('correct');
        const doe = c.printed.replace(/\s*[([](?:ACCEPT|DO NOT ACCEPT|Solution|NOTE|yes)[\s\S]*$/, '');
        expect(verdict(doe), `${c.id}: DOE's ${doe}`).not.toBe('correct');
      } else expect(verdict(q.answerLetter ?? q.answer), `${c.id}: DOE's ${c.printed}`).toBe('correct');
    }
  });

  it('takes the items of a list however a player types them', () => {
    let lists = 0;
    for (const c of DOE_KEY_CORRECTIONS) {
      const q = found.get(c.id)!;
      for (const answer of [c.answer ?? '', ...(c.accept ?? [])]) {
        const items = answer.split(/; | AND /);
        if (items.length < 2) continue;
        lists++;
        const all = [items, ...(/\b(?:any|either) order\b/.test(c.why) ? [[...items].reverse()] : [])];
        for (const x of all)
          for (const said of [x.join(', '), `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`, `${x.slice(0, -1).join(', ')}, and ${x.at(-1)}`])
            expect(judgeAnswer(q, said.toLowerCase()).verdict, `${c.id}: ${said}`).toBe('correct');
      }
    }
    expect(lists).toBeGreaterThan(20);
  });
});
