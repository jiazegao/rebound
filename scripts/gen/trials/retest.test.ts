import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { libraryBuilt, loadLibrary } from '../library';
import { asRead } from '../steps/show';
import { Said, scripted, standIn } from './standin';

// The trials keep their replies and their record of spending in the bank folder: a throwaway one here.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-retest-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));

// Nothing may have fixed the bank folder before the line above redirected it: a trial run here would then
// write its stand-in replies and spending into the real one.
const { BANK_DIR } = await import('../ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { trialArgs, TRIALS_DIR } = await import('./common');
const { novembersSubset, sampleDoe } = await import('./doe');
const { allMet, checkerMarks, chooseWriter, doeMean, NEW_MODELS, oneOfEach, preflight, screenMarks, stepOne, stepThree, stepTwo, writerMarks, YARDSTICK } = await import('./retest');

const november = (name: string) => JSON.parse(readFileSync(path.join(TRIALS_DIR, `${name}.json`), 'utf8'));
const missed = (marks: Array<{ what: string; met: boolean | null }>) => marks.filter((m) => m.met === false).map((m) => m.what);

/** November's writer comparison as if the 5.6 models had made it, with some of its figures changed. */
function comparison(change: (writer: string, set: { meanRating: number; withADoubt: number }, score: { cost: { perPassed: number } }) => void = () => {}) {
  const s = JSON.parse(JSON.stringify(november('writers.hs-late')).replaceAll('claude-opus-5-5', 'claude-opus-5-6').replaceAll('claude-sonnet-5-5', 'claude-sonnet-5-6'));
  for (const w of s.writers) w.refusals = {};
  // November's Opus 5.5 is the yardstick of both runs.
  for (const v of s.oneCheckersView) if (v.checker === 'claude-opus-5-6') v.checker = YARDSTICK;
  for (const w of s.writers) change(w.writer, s.oneCheckersView.find((v: { checker: string }) => v.checker === YARDSTICK).sets.find((x: { writer: string }) => x.writer === w.writer), w);
  return s;
}

describe('the marks for a writer', () => {
  it('pass November’s Sonnet and fail its Opus on difficulty alone', () => {
    const s = comparison();
    expect(missed(writerMarks('claude-sonnet-5-6', s))).toEqual([]);
    expect(missed(writerMarks('claude-opus-5-6', s))).toEqual(['Opus 5.5 as rater: harder (+) than DOE’s late rounds by']);
    expect(chooseWriter(s)).toMatchObject({ writer: 'claude-sonnet-5-6', why: expect.stringContaining('only one') });
  });

  it('compare a set with DOE’s late rounds as the same rater saw them, Energy left out', () => {
    expect(doeMean(november('doe-rate.claude-opus-5-5'), 'HS', 'late')).toBeCloseTo(2.47, 2);
    expect(doeMean(november('doe-rate.claude-sonnet-5-5'), 'HS', 'late')).toBeCloseTo(2.54, 2);
    const row = writerMarks('claude-sonnet-5-6', comparison()).find((m) => m.what.startsWith('Opus 5.5 as rater'))!;
    expect(row).toMatchObject({ now: '+0.06', november: '+0.06', met: true });
  });

  it('pick the writer nearer DOE’s difficulty, then the cheaper, then November’s', () => {
    // Both fit, and Opus stands nearer.
    expect(chooseWriter(comparison((w, set) => (set.meanRating = w === 'claude-opus-5-6' ? 2.5 : 2.7))).writer).toBe('claude-opus-5-6');
    // Both fit and stand as near: the cheaper by the clean question.
    expect(chooseWriter(comparison((_w, set) => (set.meanRating = 2.5)))).toMatchObject({ writer: 'claude-sonnet-5-6', why: expect.stringContaining('costs less') });
    // Neither fits.
    expect(chooseWriter(comparison((_w, set) => (set.meanRating = 3.4)))).toMatchObject({ writer: 'claude-sonnet-5-5', why: expect.stringContaining('November') });
    expect(chooseWriter(comparison((_w, set) => (set.withADoubt = 9))).writer).toBe('claude-sonnet-5-5');
    expect(missed(writerMarks('claude-sonnet-5-6', comparison((_w, _set, score) => (score.cost.perPassed = 0.09))))).toEqual(['Cost of a clean question']);
  });
});

describe('the marks for a checker', () => {
  const results = () => ({ judge: november('judge.claude-sonnet-5-5'), compute: november('compute.claude-sonnet-5-5'), source: november('source.claude-sonnet-5-5'), second: november('second.claude-opus-5-5') });

  it('are met by November’s own results', () => {
    const marks = checkerMarks(results());
    expect(missed(marks)).toEqual([]);
    expect(marks.find((m) => m.what === 'Recompute: the key’s value')!.now).toBe('59 of 60');
    expect(marks.find((m) => m.what === 'Second look: right keys called ambiguous')!.now).toBe('2 of 14');
  });

  it('are missed by a judge that lets repeats through, a search that contradicts a right key, and a second look that overturns one', () => {
    const r = results();
    r.judge.repeats.thrownAway = 51;
    r.source.rightKeys.contradicted = 1;
    r.second.spotChecks.keyWrong = 1;
    expect(missed(checkerMarks(r))).toEqual(['Judge: repeats thrown away', 'Source: right keys contradicted', 'Second look: right keys overturned']);
  });
});

describe.skipIf(!libraryBuilt())('the re-test without the API', () => {
  const library = loadLibrary();
  const sample = sampleDoe(library);

  it('holds a model on the screen to November’s results for its sibling', () => {
    const solved = november('doe-solve.claude-sonnet-5-5');
    const results = { known: { caught: 9, of: 9 }, screen: solved, rated: november('doe-rate.claude-sonnet-5-5') };
    const marks = screenMarks('claude-sonnet-5-6', results, sample);
    expect(missed(marks)).toEqual([]);
    // Sonnet 5.5 against itself: the two columns agree, over the 240 questions both runs share.
    expect(marks[1]).toMatchObject({ november: '97.5%', now: '97.5%' });
    expect(marks[2]).toMatchObject({ november: '21.3%', now: '21.3%' });

    // Three biology questions declined is one too many; a model that doubts more and misses a bad key fails there too.
    const ids = new Set(novembersSubset(sample).map((s) => s.id));
    let declined = 0;
    const worse = { ...solved, results: solved.results.map((r: { id: string; subject: string; doubts: string[] }) => (r.subject === 'biology' && declined < 3 && ++declined ? { ...r, outcome: 'refused', verdict: null } : ids.has(r.id) && r.id.endsWith('t05') ? { ...r, verdict: 'disagrees', doubts: ['x'] } : r)) };
    expect(missed(screenMarks('claude-sonnet-5-6', { ...results, known: { caught: 8, of: 9 }, screen: worse }, sample))).toEqual(expect.arrayContaining(['Wrong or disputed keys caught', 'Biology questions declined']));
  });

  it('runs every step small, and writes no summary', async () => {
    const before = readdirSync(TRIALS_DIR).sort();
    const byText = new Map(library.map((x) => [asRead(x.question), x.question]));
    const flow = scripted({ rating: 3 });
    const models = new Set<string>();
    const api = standIn((user, system, params) => {
      models.add(params.model);
      const q = byText.get(user);
      const right = q ? { answer: q.format === 'multiple_choice' ? q.choices![q.answerLetter!] : q.answer, letter: q.answerLetter ?? '' } : null;
      if (right && system.includes('Answer it as a strong, careful player would')) return { ...right, confidence: 5, otherAnswers: [], problems: [], remarks: [], seconds: 4, difficulty: 3 };
      if (right && system.includes('You check calculation questions')) return new Said(JSON.stringify({ ...right, value: null, consistent: true, problems: [], seconds: 4 }), [], 0, 1);
      if (system.includes('You check facts in practice questions')) return new Said('It agrees.\nCLAIM: x\nVERDICT: supported', [{ url: 'https://www.usgs.gov/x', title: 'USGS', quote: 'words' }], 1);
      if (system.includes('You are the last check')) return new Said(JSON.stringify({ ruling: 'key right', answer: '', reason: 'By rule.', fix: { stem: '', accept: [], reject: [] } }));
      return flow(user, system);
    });
    const args = trialArgs({ model: '', mode: 'live' }, ['--limit', '4', '--budget', '5']);

    const one = await stepOne(library, sample, args, api);
    expect(Object.keys(one)).toEqual(NEW_MODELS);
    // A solver that always agrees with the library catches the seven misprints and neither disputed key.
    expect(one['claude-opus-5-6']![0]).toMatchObject({ now: '7 of 9', met: false });

    const two = await stepTwo(library, args, api);
    expect(Object.keys(two.marks)).toEqual(NEW_MODELS);
    // The scripted rater says 3 of everything: half a point above DOE's late rounds, so neither writer fits.
    expect(two.marks['claude-sonnet-5-6']!.find((m) => m.what.startsWith('Opus 5.5 as rater'))).toMatchObject({ now: '+0.53', met: false });
    expect(two.choice.writer).toBe('claude-sonnet-5-5');

    const three = await stepThree(library, sample, 'claude-opus-5-6', args, api);
    // A second look that upholds every key overturns none of the wrong ones.
    expect(three.find((m) => m.what.startsWith('Second look: wrong'))).toMatchObject({ now: '0 of 9', met: false });
    expect(allMet(three)).toBe(false);

    expect(models).toEqual(new Set([...NEW_MODELS, YARDSTICK, 'claude-haiku-5-5']));
    expect(readdirSync(TRIALS_DIR).sort()).toEqual(before);
  }, 120_000);

  it('checks beforehand one request of every step, and says which a model will not take', async () => {
    const steps = (await oneOfEach(library, sample, 'claude-sonnet-5-6')).map((x) => x.step);
    expect(steps).toEqual(['ideas', 'ideas', 'idea-screen', 'write', 'repair', 'text-screen', 'solve', 'match', 'rate', 'compute', 'source', 'second look, search', 'second look, code']);
    const lines: string[] = [];
    const fine = await preflight(library, sample, async (params) => {
      expect(params).not.toHaveProperty('max_tokens');
      if (params.tools?.some((t) => t.type === 'web_search_20250305')) throw new Error('web search is not enabled');
      return 100;
    }, (line) => lines.push(line));
    expect(fine).toBe(false);
    // The source check and the second look with search, for each of the two set-ups.
    expect(lines.filter((l) => l.includes('REFUSED'))).toHaveLength(4);
    expect(lines.filter((l) => l.includes('taken'))).toHaveLength(22);
  }, 60_000);
});
