import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { eligible, libraryBuilt, loadLibrary, tierOf } from '../library';
import { asRead, asReadWithAnswer } from '../steps/show';
import { Refused, standIn as fake } from './standin';

// The trials keep their replies and their record of spending in the bank folder: a throwaway one here.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-trials-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));

// Nothing may have fixed the bank folder before the line above redirected it: a trial run here would then
// write its stand-in replies and spending into the real one.
const { BANK_DIR } = await import('../ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { seeded, separation, shuffled, trialArgs } = await import('./common');
const { anchorsFor, known, novembersSubset, rate, sampleDoe, screenSet, solve } = await import('./doe');
const { items: judgeItems, judgeTrial, secondReading } = await import('./judge');
const { matchItems, matchTrial } = await import('./match');

describe('the trials’ arithmetic', () => {
  it('draws the same random numbers for the same seed', () => {
    const a = seeded(42);
    const b = seeded(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(shuffled([1, 2, 3, 4, 5, 6], seeded(7))).toEqual(shuffled([1, 2, 3, 4, 5, 6], seeded(7)));
    expect(shuffled([1, 2, 3, 4, 5, 6], seeded(7)).sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('measures how well a score separates two groups', () => {
    expect(separation([1, 2], [3, 4])).toBe(1);
    expect(separation([3, 3], [3, 3])).toBe(0.5);
    expect(separation([1, 3], [2, 4])).toBe(0.75);
    expect(separation([], [1])).toBe(0.5);
  });

  it('reads a trial’s options', () => {
    expect(trialArgs({ model: 'claude-sonnet-5-5', mode: 'batch' }, ['--solve', '--limit', '40', '--mode', 'live'])).toMatchObject({ model: 'claude-sonnet-5-5', mode: 'live', limit: 40, budget: 40 });
    expect(trialArgs({ model: 'claude-sonnet-5-5', mode: 'batch' }, ['--model', 'claude-haiku-5-5', '--budget', '5']).budget).toBe(5);
    expect(() => trialArgs({ model: 'x', mode: 'batch' }, ['--mode', 'fast'])).toThrow();
  });
});

describe.skipIf(!libraryBuilt())('the DOE sample', () => {
  const library = loadLibrary();
  const sample = sampleDoe(library);

  it('is 1,200 questions, 25 toss-ups and 25 bonuses for each level, category and tier, the same every time', () => {
    expect(sample).toHaveLength(1200);
    const cells = new Map<string, number>();
    for (const s of sample) cells.set(`${s.level}/${s.subject}/${s.tier}/${s.kind}`, (cells.get(`${s.level}/${s.subject}/${s.tier}/${s.kind}`) ?? 0) + 1);
    expect(cells.size).toBe(48);
    expect([...cells.values()].every((n) => n === 25)).toBe(true);
    expect(sampleDoe(library).map((s) => s.id)).toEqual(sample.map((s) => s.id));
    expect(new Set(sample.map((s) => s.id)).size).toBe(1200);
  });

  it('takes only complete, unflagged questions of 2014 on that need no picture', () => {
    // A question corrected or noted on since the draw stays in it.
    const since = new Set(['answer-corrected', 'answer-doubtful', 'answer-outdated', 'text-corrected']);
    const ok = new Set(eligible(library).map((x) => x.question.id));
    const byId = new Map(library.map((x) => [x.question.id, x]));
    for (const s of sample) {
      const x = byId.get(s.id)!;
      const corrected = x.question.flags?.some((f) => since.has(f)) ?? false;
      expect(ok.has(s.id) || corrected, s.id).toBe(true);
      expect(x.year).toBeGreaterThanOrEqual(2014);
      expect(tierOf(x.round)).toBe(s.tier);
      expect((x.question.flags ?? []).filter((f) => !since.has(f))).toEqual([]);
    }
  });

  it('has a screening set of November’s 240 questions and every biology question', () => {
    const screen = screenSet(sample);
    const ids = new Set(screen.map((s) => s.id));
    expect(novembersSubset(sample)).toHaveLength(240);
    expect(novembersSubset(sample).every((s) => ids.has(s.id))).toBe(true);
    expect(screen).toHaveLength(400);
    expect(screen.filter((s) => s.subject === 'biology')).toHaveLength(200);
  });

  it('gives the rater anchors of each tier that are not in the sample', () => {
    const inSample = new Set(sample.map((s) => s.id));
    const a = anchorsFor(library, 'HS', 'physics', inSample);
    expect(a.early).toHaveLength(4);
    expect(a.late).toHaveLength(4);
    for (const q of [...a.early, ...a.late]) {
      expect(inSample.has(q.id)).toBe(false);
      expect(q.subject).toBe('physics');
    }
    expect(a.early.filter((q) => q.kind === 'tossup')).toHaveLength(2);
  });
});

// The trials themselves, against a stand-in for the API: the scoring must be right before any money is spent.
describe.skipIf(!libraryBuilt())('a trial run without the API', () => {
  const library = loadLibrary();
  const sample = sampleDoe(library);
  const args = (more: string[]) => trialArgs({ model: 'claude-sonnet-5-5', mode: 'live' }, ['--limit', '48', ...more]);
  const every = (n: number) => sample.filter((_, i) => i % Math.floor(sample.length / n) === 0).slice(0, n);

  it('scores a blind solver that is right nine times in ten', async () => {
    const chosen = every(48);
    const byText = new Map(chosen.map((s, i) => [asRead(s.question), { s, i }]));
    let matcherAsked = 0;
    const api = fake((user, system) => {
      // The matcher: asked only about a short answer the checker refused. "Not the answer at all" is a
      // different answer; a right answer in another form is the same one.
      if (system.includes('You help judge answers')) {
        matcherAsked += 1;
        return user.includes('<player_answer>\nnot the answer at all\n') ? { compare: 'A different answer.', verdict: 'reject' } : { compare: 'The same answer in another form.', verdict: 'accept' };
      }
      const { s, i } = byText.get(user)!;
      const q = s.question;
      // Every tenth is wrong; every seventh gives the right short answer with words round it that the checker will not take.
      const wrong = i % 10 === 0;
      const wordy = !wrong && i % 7 === 0 && q.format === 'short_answer';
      const letter = q.format === 'multiple_choice' ? (wrong ? (q.answerLetter === 'W' ? 'X' : 'W') : q.answerLetter) : '';
      const right = q.format === 'multiple_choice' ? q.choices![q.answerLetter!] : q.answer;
      return { answer: wrong ? 'not the answer at all' : wordy ? `the thing that is called ${right}, as taught` : right, letter, confidence: wrong ? 2 : 5, otherAnswers: [], problems: wrong ? [{ kind: 'ambiguous', note: 'unsure' }] : [], remarks: ['A remark.'], seconds: 4, difficulty: s.tier === 'late' ? 4 : 2 };
    });
    const summary = await solve(chosen, args(['--mode', 'batch']), api);
    const wrongShort = chosen.filter((s, i) => i % 10 === 0 && s.question.format === 'short_answer').length;
    expect(summary.answered).toBe(48);
    // The matcher is asked about every short answer the checker did not accept, and settles each.
    expect(summary.matcher.asked).toBe(matcherAsked);
    expect(summary.matcher.rejected).toBe(wrongShort);
    expect(summary.matcher.accepted).toBe(matcherAsked - wrongShort);
    expect(summary.matcher.accepted).toBeGreaterThan(0);
    expect(api.calls).toBe(48 + matcherAsked);
    // After the matcher, only the five wrong answers disagree; by the checker alone, the wordy right ones did too.
    expect(summary.all.disagrees).toBeCloseTo(5 / 48, 2);
    expect(summary.all.agrees).toBeCloseTo(43 / 48, 2);
    expect(summary.byTheAnswerCheckerAlone.agrees).toBeLessThan(summary.all.agrees);
    expect(summary.disagreements).toHaveLength(5);
    expect(summary.flagged.questions).toBe(5);
    expect(summary.flagged.amongDisagreements).toBe(1);
    expect(summary.difficulty.HS.separation).toBe(1);
    expect(summary.calls.batch).toBe(true);
    expect(summary.calls.costPerCall).toBeCloseTo((100 * 2 + 400 * 10 + 700 * 0.1) / 1e6 / 2, 6);
    // Asked again, nothing is sent: the replies are on file.
    await solve(chosen, args(['--mode', 'batch']), api);
    expect(api.calls).toBe(48 + matcherAsked);
  }, 60_000);

  it('counts what a solver declines as declined, by subject, and asks no other model', async () => {
    const chosen = every(48);
    const byText = new Map(chosen.map((s) => [asRead(s.question), s]));
    const models = new Set<string>();
    const api = fake((user, system, params) => {
      models.add(params.model);
      if (system.includes('You help judge answers')) return { compare: 'The same.', verdict: 'accept' };
      const q = byText.get(user)!.question;
      if (q.subject === 'biology') return new Refused('bio');
      return { answer: q.format === 'multiple_choice' ? q.choices![q.answerLetter!] : q.answer, letter: q.answerLetter ?? '', confidence: 5, otherAnswers: [], problems: [], remarks: [], seconds: 4, difficulty: 2 };
    });
    const summary = await solve(chosen, { ...args([]), model: 'claude-sonnet-5-6' }, api);
    expect(summary.declined).toMatchObject({ questions: 8, bySubject: { biology: 8 }, categories: { bio: 8 } });
    expect(summary.answered).toBe(40);
    expect(summary.all.agrees).toBe(1);
    expect(summary.calls).toMatchObject({ refusals: { bio: 8 } });
    // Every answer it gave was right, so the matcher had nothing to rule on, and no fallback was asked.
    expect(models).toEqual(new Set(['claude-sonnet-5-6']));
  }, 60_000);

  it('shows the rater the same anchors in a small run as in the full one', async () => {
    const seen = new Map<string, string>();
    const api = fake((user, system) => {
      seen.set(user, system);
      return { score: 3, reason: 'by rule' };
    });
    await rate(library, sample.slice(0, 2), { ...args([]), model: 'claude-opus-5-6' }, api, sample);
    const small = new Map(seen);
    seen.clear();
    await rate(library, sample, { ...args([]), model: 'claude-opus-5-5' }, api);
    expect(small.size).toBe(1);
    for (const [user, system] of small) expect(seen.get(user)).toBe(system);
  }, 60_000);

  it('scores a rater that follows the tiers', async () => {
    const chosen = every(48);
    const tiers = new Map(chosen.map((s) => [asReadWithAnswer(s.question), s.tier]));
    const api = fake((user) => ({ score: tiers.get(user) === 'late' ? 4 : 2, reason: 'by its round' }));
    const summary = await rate(library, chosen, args([]), api);
    // One question from each of the 48 cells, so each is its cell's quarter.
    expect(summary.rated).toBe(48);
    expect(summary.HS).toEqual({ early: 2, late: 4, separation: 1 });
    expect(summary.MS.early).toBe(2);
  }, 60_000);

  it('counts a misprinted letter as caught when the solver gives the corrected one', async () => {
    const byId = new Map(library.map((x) => [x.question.id, x.question]));
    const byText = new Map([...byId.values()].map((q) => [asRead(q), q]));
    const api = fake((user) => {
      const q = byText.get(user)!;
      return { answer: q.choices?.[q.answerLetter!] ?? q.answer, letter: q.answerLetter ?? '', confidence: 5, otherAnswers: [], problems: [], remarks: [], seconds: 3, difficulty: 2 };
    });
    const summary = await known(library, args([]), api);
    expect(summary.of).toBe(9);
    // A solver that always agrees with the library catches the seven corrected letters and neither disputed key.
    expect(summary.caught).toBe(7);
    expect(summary.results.filter((r) => r.kind === 'disputed key').every((r) => r.caught === false)).toBe(true);
  }, 60_000);

  it('scores a judge that calls everything the same as the first question listed', async () => {
    const api = fake((user) => {
      const first = /<library>\n\[([^\]]+)\]/.exec(user)?.[1] ?? '';
      return { tests: 'test', closest: first ? [{ id: first, tests: 'test', compare: 'test', relation: 'same' }] : [] };
    });
    const summary = await judgeTrial(trialArgs({ model: 'claude-haiku-5-5', mode: 'live' }, ['--limit', '70']), api);
    expect(summary.repeats.drafts).toBe(55);
    expect(summary.repeats.thrownAway).toBe(55);
    // The 63 labelled pairs come first, then seven of the final rounds' other questions.
    expect(summary.templates.drafts + summary.different.drafts).toBe(15);
    expect(summary.different.kept).toBe(0);
    expect(new Set(summary.results.map((r) => r.n)).size).toBe(70);
    // Naming the first question listed is right only when the pilot's match heads the list.
    expect(summary.repeats.namedTheMatch).toBeGreaterThan(10);
    expect(summary.repeats.namedTheMatch).toBeLessThan(55);
    expect(summary.results.filter((r) => r.label === 'same').every((r) => r.searchFoundIt)).toBe(true);
    // Against the second reading: three of the 55 are set aside as arguable, and a judge that throws everything away keeps nothing.
    expect(summary.afterSecondReading.repeats.pilotLabelled).toEqual({ drafts: 52, thrownAway: 52 });
    expect(summary.afterSecondReading.different.kept).toBe(0);
  }, 60_000);

  it('puts DOE’s own alternates to the matcher with their list hidden, and counts a refused entry it accepts', async () => {
    const items = matchItems(library, 20);
    expect(items.filter((it) => it.from === 'accept')).toHaveLength(20);
    expect(items.filter((it) => it.from === 'reject')).toHaveLength(20);
    for (const it of items) {
      const original = library.find((x) => x.question.id === it.id.slice(it.from.length + 1))!.question;
      expect(it.from === 'accept' ? original.accept : original.reject).toContain(it.said);
      // The list the entry came from is hidden; the other is shown.
      expect(it.from === 'accept' ? it.question.accept : it.question.reject).toEqual([]);
      expect(it.from === 'accept' ? it.question.reject : it.question.accept).toEqual(it.from === 'accept' ? original.reject : original.accept);
    }
    expect(matchItems(library, 20).map((it) => it.id)).toEqual(items.map((it) => it.id));
    // A matcher that accepts everything: every ACCEPT entry right, every DO NOT ACCEPT entry wrong.
    const api = fake((user) => {
      expect(user).toContain('<player_answer>');
      return { compare: 'test', verdict: 'accept' };
    });
    const summary = await matchTrial(library, trialArgs({ model: 'claude-haiku-5-5', mode: 'live' }, ['--limit', '40']), api);
    expect(summary.acceptEntries).toMatchObject({ entries: 20, accepted: 20 });
    expect(summary.doNotAcceptEntries).toMatchObject({ entries: 20, accepted: 20, rejected: 0 });
    expect(summary.doNotAcceptEntriesAccepted).toHaveLength(20);
  }, 60_000);

  it('has a second reading that matches the drafts it names', () => {
    const all = judgeItems();
    const reread = secondReading();
    expect(reread.size).toBe(22);
    for (const [n, r] of reread) {
      expect(all[n - 1]!.id, `entry ${n}`).toBe(r.id);
      expect(all[n - 1]!.label, `entry ${n}`).toBe(r.was);
      // What it was read beside is a real library question.
      expect(library.some((x) => x.question.id === r.with), r.with).toBe(true);
    }
    expect([...reread.values()].filter((r) => r.now === 'repeat')).toHaveLength(13);
  });
});
