/**
 * Regression check against the real DOE library (skipped if the data has not been built):
 * each question's own printed answer, its ACCEPT alternatives and, for multiple choice, its
 * letter and choice text must be judged correct. Run for the high school and the middle school sets.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Question, QuestionSet } from '../schema';
import { asksForAll } from './asks';
import { listedChoices } from './choices';
import { judgeAnswer } from './judge';

const dir = join(process.cwd(), 'public/data/doe');
const filesOf = (re: RegExp) => (existsSync(dir) ? readdirSync(dir).filter((f) => re.test(f)) : []);

const LEVELS = [
  { name: 'high school', files: filesOf(/^doe-hs-\d+\.json$/), minChecked: 15_000 },
  // doe-ms-01.json ... doe-ms-16.json and doe-ms-finals.json
  { name: 'middle school', files: filesOf(/^doe-ms-[a-z0-9-]+\.json$/), minChecked: 15_000 },
];

for (const level of LEVELS) {
  describe.skipIf(level.files.length === 0)(`answer checker on the real DOE ${level.name} library`, () => {
    it('accepts at least 99.9% of printed answers', () => {
      let checked = 0;
      const failures: string[] = [];
      const check = (q: Question, response: string) => {
        if (!response.trim()) return;
        checked++;
        if (judgeAnswer(q, response).verdict !== 'correct') failures.push(`${q.id}: ${response}`);
      };
      for (const file of level.files) {
        const set = JSON.parse(readFileSync(join(dir, file), 'utf8')) as QuestionSet;
        for (const round of set.rounds) {
          for (const pair of round.pairs) {
            for (const q of [pair.tossup, pair.bonus]) {
              if (!q || q.flags?.includes('answer-missing') || q.flags?.includes('choices-missing')) continue;
              if (q.format === 'multiple_choice' && q.answerLetter && q.choices) {
                check(q, q.answerLetter);
                check(q, q.choices[q.answerLetter]);
              } else {
                check(q, q.answer);
                q.accept.forEach((a) => check(q, a));
              }
            }
          }
        }
      }
      expect(checked).toBeGreaterThan(level.minChecked);
      expect(failures.length / checked).toBeLessThan(0.001);
    });

    // Rule A-2 f, both ways. DOE's key gives the numbers; the names come from the question.
    it('tells right picks of listed choices from wrong ones, by number and by name', () => {
      let right = 0;
      let wrong = 0;
      const failures: string[] = [];
      const check = (q: Question, response: string, want: string) => {
        if (judgeAnswer(q, response).verdict !== want) failures.push(`${q.id}: "${response}" is not ${want}`);
      };
      for (const file of level.files) {
        const set = JSON.parse(readFileSync(join(dir, file), 'utf8')) as QuestionSet;
        for (const q of set.rounds.flatMap((r) => r.pairs.flatMap((p) => [p.tossup, p.bonus]))) {
          if (!q || q.format !== 'short_answer' || !/^(?:\d(?:,? AND \d|, \d)*|ALL|NONE)$/.test(q.answer)) continue;
          const choices = asksForAll(q.stem) ? listedChoices(q.stem) : null;
          if (!choices?.numbered || choices.names.length > 5) continue;
          const { names } = choices;
          const key = q.answer === 'ALL' ? names.map((_, i) => i + 1) : q.answer === 'NONE' ? [] : q.answer.match(/\d/g)!.map(Number);
          for (let bits = 1; bits < 1 << names.length; bits++) {
            const pick = names.flatMap((_, i) => (bits & (1 << i) ? [i + 1] : []));
            const same = pick.join() === [...key].sort().join();
            const want = same ? 'correct' : 'incorrect';
            if (same) right++;
            else wrong++;
            check(q, pick.length > 2 ? `${pick.slice(0, -1).join(', ')}, and ${pick.at(-1)}` : pick.join(' and '), want);
            check(q, pick.map((k) => names[k - 1]).reverse().join(', '), want);
          }
          check(q, 'all', key.length === names.length ? 'correct' : 'incorrect');
          check(q, 'none', key.length === 0 ? 'correct' : 'incorrect');
        }
      }
      expect(right).toBeGreaterThan(300);
      expect(wrong).toBeGreaterThan(2_500);
      expect(failures).toEqual([]);
    });
  });
}
