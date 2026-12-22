import { describe, expect, it } from 'vitest';
import { answerKey, chooseIdeas, draftQuery, ideaGroups, makeDrafts, offAim, type FlowContext, type FlowModels, type ScreenedIdea, type Stage } from './flow';
import { questionHash } from './hash';
import { loadLabs } from './labs';
import { libraryBuilt, loadLibrary, topicsById } from './library';
import { LOCAL_MODEL, NO_USAGE, type ModelReply, type ModelRequest } from './llm';
import { loadProfile } from './profile';
import { buildIndex } from './search';
import { loadSources } from './sources';
import { Said, scripted, type Script } from './trials/standin';
import type { NewsItem, QuestionText, Slot } from './types';

const slot = (id: string, more: Partial<Slot> = {}): Slot => ({ id, level: 'HS', tier: 'late', kind: id.includes('t') ? 'tossup' : 'bonus', subject: 'biology', form: 'short_answer', skill: 'recall', topic: 'biology.genetics', ...more });
const idea = (answer: string, relation: ScreenedIdea['relation'], dropped?: string): ScreenedIdea => ({ idea: { answer, fact: `About ${answer}.`, cue: 'A cue.' }, relation, match: '', reason: '', ...(dropped ? { dropped } : {}) });

describe('grouping slots for ideas', () => {
  it('asks for the slots of a kind and topic together, two at most, and for each Energy slot alone', () => {
    const groups = ideaGroups([slot('t01'), slot('b01'), slot('t02', { topic: 'biology.cells' }), slot('b02'), slot('t04', { subject: 'energy', topic: 'energy.solar' }), slot('b04', { subject: 'energy', topic: 'energy.solar' })]);
    expect(groups.map((g) => g.map((s) => s.id))).toEqual([['t01'], ['b01', 'b02'], ['t02'], ['t04'], ['b04']]);
    expect(ideaGroups([slot('t01'), slot('t07'), slot('t13')]).map((g) => g.map((s) => s.id))).toEqual([['t01', 't07'], ['t13']]);
  });
});

describe('choosing a slot’s idea', () => {
  it('takes the idea furthest from the library, in the writer’s order, and keeps the next as a spare', () => {
    const ideas = [idea('A', 'related'), idea('B', 'same', 'repeat'), idea('C', 'new'), idea('D', 'template')];
    const taken = new Set<string>();
    expect(chooseIdeas(ideas, taken)).toEqual({ chosen: ideas[2]!.idea, spare: ideas[0]!.idea });
    expect([...taken]).toEqual(['c']);
  });

  it('passes over an answer another slot has taken, and says so', () => {
    const ideas = [idea('Mitosis', 'new'), idea('Meiosis', 'related')];
    expect(chooseIdeas(ideas, new Set(['mitosis']))).toEqual({ chosen: ideas[1]!.idea });
    expect(ideas[0]!.dropped).toMatch(/same answer/);
    expect(chooseIdeas([idea('X', 'same', 'repeat')], new Set())).toEqual({});
  });

  it('takes the idea rated nearest a slot’s aim first, and only then the furthest from the library', () => {
    const rated = (answer: string, rating: number | null, relation: ScreenedIdea['relation'] = 'new') => ({ ...idea(answer, relation), rating });
    const ideas = () => [rated('Four', 4), rated('One', 1, 'related'), rated('Two', 2), rated('Unrated', null)];
    // One rated 1 and one that could not be rated are as far off, and then "new" comes before "related".
    expect(chooseIdeas(ideas(), new Set(), 2)).toMatchObject({ chosen: { answer: 'Two' }, spare: { answer: 'Unrated' } });
    expect(chooseIdeas(ideas(), new Set(), 4).chosen!.answer).toBe('Four');
    // One that could not be rated counts as the middle.
    expect(chooseIdeas(ideas(), new Set(), 3).chosen!.answer).toBe('Unrated');
    expect(chooseIdeas(ideas(), new Set()).chosen!.answer).toBe('Four');
  });
});

describe('a draft as search takes it', () => {
  it('has the stem, the answer and the choices', () => {
    expect(draftQuery({ kind: 'tossup', subject: 'biology', format: 'short_answer', stem: 'What?', answer: 'X', accept: [], reject: [] })).toEqual({ stem: 'What?', answer: 'X' });
  });
});

describe.skipIf(!libraryBuilt())('the flow from slots to checked drafts', () => {
  const library = loadLibrary();
  const questions = library.map((x) => x.question);
  const index = buildIndex(questions);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const base = { library, index, byId, topicOf: topicsById('HS'), checks: { profile: loadProfile(), labs: loadLabs() }, salt: 'test' };

  /** A `send` that answers by the scripted pipeline, and keeps what each stage was asked. */
  function sender(script: Script) {
    const answer = scripted(script);
    const asked: Partial<Record<Stage, ModelRequest[]>> = {};
    const send: FlowContext['send'] = async (stage, _model, _prompt, requests) => {
      asked[stage] = [...(asked[stage] ?? []), ...requests];
      return new Map(requests.map((r): [string, ModelReply] => {
        const made = answer(r.user, r.system, { model: r.model });
        const said = made instanceof Said ? { text: made.text, citations: made.citations, codeRuns: made.codeRuns } : { text: JSON.stringify(made), json: made, citations: [], codeRuns: 0 };
        return [r.id, { id: r.id, step: r.step, model: r.model, at: '2026-11-21T00:00:00.000Z', outcome: 'ok', ...said, usage: { ...NO_USAGE, input: 1000, output: 100 }, batch: false, cost: 0.01 }];
      }));
    };
    return { send, asked };
  }

  const slots = [
    slot('t01', { form: 'multiple_choice', letter: 'Y' }),
    slot('b01'),
    slot('t02', { topic: 'biology.cells', form: 'multiple_choice', letter: 'X' }),
    slot('b02', { topic: 'biology.cells', form: 'identify_all' }),
    slot('t03', { subject: 'chemistry', topic: 'chemistry.organic' }),
    slot('b03', { subject: 'chemistry', topic: 'chemistry.organic', form: 'rank' }),
    slot('t05', { subject: 'physics', topic: 'physics.fluids', form: 'multiple_choice', letter: 'Z' }),
    slot('b05', { subject: 'physics', topic: 'physics.fluids' }),
  ];
  const models = { writer: 'claude-opus-5-5', ideaJudge: 'claude-haiku-5-5', matcher: 'claude-haiku-5-5', checker: 'claude-sonnet-5-5' };

  it('takes every slot from ideas to a solved draft when nothing goes wrong', async () => {
    const { send, asked } = sender({});
    const { runs, costs } = await makeDrafts(slots, models, { ...base, send });
    expect(runs.map((r) => r.outcome)).toEqual(Array(8).fill('passed'));
    // Four topics, each with a toss-up and a bonus, so eight idea requests; three ideas a slot, each screened; the first of each repeats the library.
    expect(asked.ideas).toHaveLength(8);
    expect(asked['idea-screen']).toHaveLength(24);
    expect(runs.every((r) => r.ideas[0]!.dropped && r.chosen === r.ideas[2]!.idea && r.spare === r.ideas[1]!.idea)).toBe(true);
    // The writer is shown library questions near its idea, and the checkers only the question.
    expect(asked.write![0]!.user).toMatch(/<library_questions_near_this_idea>\n\[doe-/);
    expect(asked.solve![0]!.user).not.toContain('ANSWER');
    expect(asked.repair).toBeUndefined();
    // The key is moved to the letter the plan asked for.
    expect(runs[0]!.written!.draft.question.answerLetter).toBe('Y');
    expect(runs[0]!.written!.draft.question.choices!.Y).toBe('Rightnamet01');
    expect(runs[3]!.written!.draft.question.answer).toBe('1, 3');
    expect(runs.every((r) => r.judgment?.relation === 'new' && r.doubts.length === 0)).toBe(true);
    // No anchors were given, so nothing was rated.
    expect(asked.rate).toBeUndefined();
    expect(runs[0]!.rating).toBeUndefined();
    expect(costs.ideas).toMatchObject({ model: 'claude-opus-5-5', calls: 8 });
    expect(costs.ideas!.cost).toBeCloseTo(0.08, 6);
    expect(costs.solve).toMatchObject({ model: 'claude-sonnet-5-5', calls: 8 });
    expect(costs['idea-screen']!.usage.input).toBe(24_000);
  }, 60_000);

  it('drops a slot at the stage that fails it, and sends a doubt to the second look', async () => {
    const { send, asked } = sender({
      idea: (s, n) => (s === 'b01' ? 'reversed' : n === 1 ? 'same' : 'new'),
      brokenOnce: new Set(['t02']),
      brokenTwice: new Set(['b02']),
      textRepeats: new Set(['t03']),
      solverWrong: new Set(['b03', 'b05']),
      solverFlags: new Set(['t05']),
      rating: 2,
    });
    const anchors = { early: [], late: [] };
    const { runs } = await makeDrafts(slots, models, { ...base, send, anchors: () => anchors });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    expect(by.t01!.outcome).toBe('passed');
    expect(by.b01!.ended).toEqual({ stage: 'idea-screen', reason: 'Every idea repeats the library, or another slot’s idea.' });
    expect(by.b01!.written).toBeUndefined();
    // One repair fixed t02; b02 failed twice and is dropped with the rules it broke.
    expect(asked.repair!.map((r) => r.id)).toEqual(['repair-t02', 'repair-b02']);
    expect(by.t02!).toMatchObject({ outcome: 'passed', repaired: true });
    expect(by.b02!.ended!.stage).toBe('style');
    expect(by.b02!.ended!.reason).toContain('list-answer');
    expect(by.t03!.ended!.stage).toBe('text-screen');
    expect(by.t03!.ended!.reason).toMatch(/^The library already asks it \(same with doe-/);
    // A solver who disagrees, or reports a fault, raises a doubt; it does not reject.
    expect(by.b03!.outcome).toBe('second-look');
    expect(by.b03!.doubts[0]).toBe('A solver who saw only the question answered 1, 2, 3, with confidence 3 of 5.');
    expect(by.t05!.outcome).toBe('second-look');
    expect(by.t05!.doubts).toEqual(['A solver reported a fault (ambiguous): Two readings.']);
    // A short answer the checker refuses goes to the matcher, which here rules it a different answer.
    // (A "Rank" question is a short answer too, so its wrong list is asked about as well.)
    expect(asked.match!.map((r) => r.id)).toEqual(['match-b03', 'match-b05']);
    expect(asked.match![1]!.user).toContain('<player_answer>\nsomething else\n</player_answer>');
    expect(by.b05!.match).toEqual({ verdict: 'reject', why: 'By rule.' });
    expect(by.b05!.outcome).toBe('second-look');
    expect(by.b05!.doubts).toEqual(['A solver who saw only the question answered something else, with confidence 3 of 5.']);
    // Only what came through is solved and rated.
    expect(asked.solve!.map((r) => r.id)).toEqual(['solve-t01', 'solve-t02', 'solve-b03', 'solve-t05', 'solve-b05']);
    expect(asked.rate).toHaveLength(5);
    expect(by.t01!.rating).toBe(2);
    expect(by.b02!.rating).toBeUndefined();
  }, 60_000);

  it('counts another answer the solver names only when the matcher too finds it different', async () => {
    const { send, asked } = sender({ solverAlso: new Set(['b01', 't03']) });
    const { runs } = await makeDrafts(slots, models, { ...base, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    // Each of the two named two other answers: the key in other words, which the matcher accepts, and a different one.
    expect(asked.match!.map((r) => r.id)).toEqual(['other-b01-1', 'other-b01-2', 'other-t03-1', 'other-t03-2']);
    expect(asked.match![0]!.user).toContain('<player_answer>\nZEDB01 (as it is also written)\n</player_answer>');
    expect(by.b01!.doubts).toEqual(['A solver thought "something different" could also be defended.']);
    expect(by.b01!.outcome).toBe('second-look');
    expect(by.t03!.doubts).toHaveLength(1);
    expect(runs.filter((r) => r.outcome === 'passed')).toHaveLength(6);
  }, 60_000);

  it('refuses a checker that is the writer’s own model, and slots that share an id', async () => {
    const { send } = sender({});
    await expect(makeDrafts(slots, { ...models, checker: 'claude-opus-5-5' }, { ...base, send })).rejects.toThrow(/writer’s model/);
    // A newer model of the writer's family is no better: it shares the family's blind spots.
    await expect(makeDrafts(slots, { ...models, checker: 'claude-opus-5-6' }, { ...base, send })).rejects.toThrow(/of its family/);
    await expect(makeDrafts([slot('t01'), slot('t01')], models, { ...base, send })).rejects.toThrow(/same id/);
  });

  it('drops the later of two drafts that ask the same thing, and only while the earlier one stands', async () => {
    const { send, asked } = sender({ sameAs: { b01: 't01', t03: 't02', b03: 't03' }, textRepeats: new Set(['t02']) });
    const { runs } = await makeDrafts(slots, models, { ...base, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    expect(by.t01!.outcome).toBe('passed');
    expect(by.b01!.ended).toEqual({ stage: 'text-screen', reason: 'Another of our own questions already asks it (same with t01): The same fact.' });
    // t02 repeats the library and falls, so t03 is not dropped for being like it; and b03 is, for being like t03.
    expect(by.t02!.ended!.reason).toMatch(/^The library already asks it/);
    expect(by.t03!.outcome).toBe('passed');
    expect(by.t03!.judgment!.closest.map((c) => c.id)).not.toContain('t02');
    expect(by.b03!.ended!.reason).toContain('same with t03');
    // A draft is held against those before it, never against those after it.
    const shown = Object.fromEntries(asked['text-screen']!.map((r) => [r.id, [...r.user.matchAll(/^\[([tb]\d\d)\]/gm)].map((m) => m[1])]));
    expect(shown['tj-t01']).toEqual([]);
    expect(shown['tj-b01']).toEqual(['t01']);
    expect(shown['tj-b05']!.length).toBeGreaterThan(0);
  }, 60_000);

  it('screens ideas and drafts against our own questions too, and takes no answer one of them has', async () => {
    const mine: QuestionText = { kind: 'tossup', subject: 'biology', format: 'short_answer', stem: 'What gene is the test answer of an earlier round, with zebra quartz words?', answer: 'ANSWER 3 OF SLOT T01', accept: [], reject: [] };
    const { send, asked } = sender({ sameAs: { b01: 'rb-hs-000001' } });
    const { runs } = await makeDrafts(slots, models, { ...base, send, others: [{ id: 'rb-hs-000001', question: mine, topic: 'biology.genetics' }] });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    expect(asked.ideas![0]!.user).toContain('answer 3 of slot t01');
    expect(asked['idea-screen']!.some((r) => r.user.includes('[rb-hs-000001]'))).toBe(true);
    // The scripted judge likes a slot's third idea best; t01's is the earlier question's answer, so its second is taken.
    expect(by.t01!.chosen!.answer).toBe('Answer 2 of slot t01');
    expect(by.b01!.ended?.reason ?? '').toMatch(/Another of our own questions already asks it \(same with rb-hs-000001\)/);
    expect(answerKey('42')).toBe('');
    expect(answerKey('ALL')).toBe('');
    expect(answerKey('1, 3')).toBe('');
    expect(answerKey('Mitochondria')).toBe('mitochondria');
  }, 60_000);

  /* The key's checks, joined (verify.ts). */

  const all: FlowModels = { writer: 'claude-sonnet-5-5', ideaJudge: 'claude-haiku-5-5', matcher: 'claude-haiku-5-5', checker: 'claude-opus-5-6', full: { secondSolver: LOCAL_MODEL, recompute: 'claude-opus-5-6', source: 'claude-sonnet-5-6', secondLook: 'claude-opus-5-6' } };
  const item: NewsItem = { id: 'oak-ridge-2026-12-01-abc123', lab: 'Oak Ridge National Laboratory', date: '2026-12-01', url: 'https://www.ornl.gov/news/test', title: 'A test item', summary: 'Scientists tested a thing. It worked by rule.', topic: 'energy.doe-labs' };
  const whole = { ...base, sources: loadSources(), news: new Map([[item.id, item]]), anchors: () => ({ early: [], late: [] }) };
  const nine = [...slots, slot('t07', { subject: 'math', topic: 'math.algebra', skill: 'computation' }), slot('t04', { subject: 'energy', topic: 'energy.doe-labs', newsId: item.id }), slot('b04', { subject: 'energy', topic: 'energy.doe-labs', skill: 'computation', newsId: item.id })];

  it('passes a question both solvers, and the calculation or a page, agree with, and records every check', async () => {
    const { send, asked } = sender({});
    const { runs, costs } = await makeDrafts(nine, all, { ...whole, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    expect(runs.map((r) => [r.slot.id, r.outcome, r.ended])).toEqual(nine.map((s) => [s.id, 'passed', undefined]));
    // Both solvers are sent the same words, and nothing but the question.
    expect(asked['solve-2']!.map((r) => r.user)).toEqual(asked.solve!.map((r) => r.user));
    expect(asked['solve-2']!.every((r) => r.model === LOCAL_MODEL && !r.user.includes('ANSWER'))).toBe(true);
    // Calculations are worked in code and facts looked up; an Energy question is looked up either way, for its opening.
    expect(asked.compute!.map((r) => r.id)).toEqual(['compute-t07', 'compute-b04']);
    expect(asked.source!.map((r) => r.id)).toEqual([...slots.map((s) => `source-${s.id}`), 'source-t04', 'source-b04']);
    expect(asked['second-look']).toBeUndefined();
    // Every Energy request carries its item, and the question it gave passes the check for a dated source.
    for (const stage of ['ideas', 'write', 'source'] as const) for (const r of asked[stage]!.filter((x) => /[tb]04/.test(x.id))) expect(r.user, r.id).toContain('A test item');
    expect(asked.source!.filter((r) => r.user.includes('OPENING:')).map((r) => r.id)).toEqual(['source-t04', 'source-b04']);
    expect(by.t04!.written!.draft).toMatchObject({ sources: [{ url: item.url, published: '2026-12-01' }], asOf: '2026-12-01' });
    expect(by.t04!.findings.filter((f) => f.level === 'error')).toEqual([]);
    expect(by.t04!.source!.opening).toBe('true');
    // A record of each check, on the words as they stand.
    const names = ['style', 'original', 'solve', 'solve-2'];
    expect(Object.keys(by.t01!.checks).sort()).toEqual([...names, 'source', 'difficulty'].sort());
    expect(Object.keys(by.t07!.checks).sort()).toEqual([...names, 'compute', 'difficulty'].sort());
    for (const run of runs) for (const check of Object.values(run.checks)) expect(check).toMatchObject({ passed: true, textHash: questionHash(run.written!.draft.question) });
    expect(by.t01!.checks['solve-2']).toMatchObject({ by: LOCAL_MODEL, prompt: expect.any(String), tokens: { input: 1000, output: 100 }, details: { verdict: 'agrees', seconds: 4 } });
    expect(costs['solve-2']).toMatchObject({ model: LOCAL_MODEL, calls: 11 });
  }, 60_000);

  it('sends every doubt to the second look in plain words, and drops what it finds wrong', async () => {
    const { send, asked } = sender({
      solverWrong: new Set(['b01']),
      second: { wrong: new Set(['t02']), flags: new Set(['b01']) },
      computeWrong: new Set(['t07']),
      noCode: new Set(['b04']),
      source: { t03: 'not found', b03: 'contradicted' },
      ruling: { b01: 'key wrong', b03: 'key right' },
    });
    const { runs } = await makeDrafts(nine, all, { ...whole, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    const told = Object.fromEntries(asked['second-look']!.map((r) => [r.id, /<what_the_checks_found>\n([\s\S]*?)\n<\/what_the_checks_found>/.exec(r.user)![1]!]));
    expect(Object.keys(told).sort()).toEqual(['second-b01', 'second-b03', 'second-b04', 'second-t02', 'second-t03', 'second-t07']);
    expect(told['second-b01']).toBe('- A solver who saw only the question answered something else, with confidence 3 of 5.\n- A second solver reported a fault (ambiguous): Two readings.');
    expect(told['second-t02']).toMatch(/^- A second solver who saw only the question answered [WXYZ]\) Wrongnamet02, with confidence 3 of 5\.$/);
    expect(told['second-t07']).toBe('- Working it out in code gave 1.');
    expect(told['second-b04']).toBe('- No calculation in code could be made for it.');
    expect(told['second-t03']).toBe('- No page on the approved sites was found that supports the claim "The claim of slot t03.".');
    expect(told['second-b03']).toBe('- A search found a page that goes against the answer line. An account.');
    // A calculation is looked at again with code, a fact with a search, and an Energy question beside its item.
    const second = Object.fromEntries(asked['second-look']!.map((r) => [r.id, r]));
    expect(second['second-t07']!.code).toBe(true);
    expect(second['second-t03']!.search).toBeDefined();
    expect(second['second-b04']!.user).toContain('the opening must be true to it');
    // Never the writer's reasons.
    expect(asked['second-look']!.every((r) => !r.user.includes('Worked example') && !/why/i.test(told[r.id]!))).toBe(true);
    expect(by.b01!.ended).toEqual({ stage: 'second-look', reason: 'The key is wrong: By rule.' });
    expect(by.b03!.outcome).toBe('passed');
    // Upheld: the doubt stays on record as a failed check, and the second look beside it as one that passed.
    expect(by.t02!.outcome).toBe('passed');
    expect(by.t02!.checks['solve-2']!.passed).toBe(false);
    expect(by.t02!.checks['second-look']).toMatchObject({ passed: true, by: 'claude-opus-5-6', details: { ruling: 'key right' } });
    expect(by.t01!.checks['second-look']).toBeUndefined();
  }, 60_000);

  it('mends an ambiguous question once, and puts the new words through every check again', async () => {
    const { send, asked } = sender({
      solverFlags: new Set(['t01', 't03', 't05']),
      falseOpening: new Set(['t04']),
      ruling: { t01: 'ambiguous', t03: 'ambiguous', t04: 'ambiguous', t05: 'ambiguous' },
      second: { flags: new Set() },
      noFix: new Set(['t05']),
      textRepeats: new Set(),
    });
    const { runs } = await makeDrafts(nine, all, { ...whole, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    // The opening is one of the doubts, and is mended like any other.
    expect(asked['second-look']!.find((r) => r.id === 'second-t04')!.user).toContain('The opening sentence may not be true to the laboratory');
    for (const id of ['t01', 't03', 't04']) {
      expect(by[id]!.outcome, id).toBe('passed');
      expect(by[id]!.written!.draft.question.stem).toContain('(mended)');
      expect(by[id]!.before!.question.stem).not.toContain('(mended)');
      expect(by[id]!.before!.ruling.ruling).toBe('ambiguous');
      // Each check on record ran on the new words; the old ones are kept with the old question.
      const now = questionHash(by[id]!.written!.draft.question);
      for (const [name, check] of Object.entries(by[id]!.checks)) expect(check!.textHash, `${id} ${name}`).toBe(now);
      expect(by[id]!.before!.checks.solve!.textHash).toBe(questionHash(by[id]!.before!.question));
    }
    for (const stage of ['text-screen', 'solve', 'solve-2', 'source'] as const) expect(asked[stage]!.filter((r) => r.id.endsWith('-m')).map((r) => r.id.split('-').slice(1, 2)[0]).sort(), stage).toEqual(['t01', 't03', 't04']);
    expect(by.t05!.ended!.reason).toMatch(/^Ambiguous, and no small change would mend it/);
  }, 60_000);

  it('drops a mended question that is doubted and not upheld', async () => {
    // The solver reports the fault in the new words as well, which the script does only for a slot named here.
    const answer = scripted({ solverFlags: new Set(['t01', 'b01']), ruling: { t01: 'ambiguous', b01: 'ambiguous' }, rulingAfter: { t01: 'ambiguous', b01: 'key right' } });
    const asked: Partial<Record<Stage, ModelRequest[]>> = {};
    const send: FlowContext['send'] = async (stage, _m, _p, requests) => {
      asked[stage] = [...(asked[stage] ?? []), ...requests];
      return new Map(requests.map((r): [string, ModelReply] => {
        let made = answer(r.user, r.system, { model: r.model });
        if (stage === 'solve' && r.id.endsWith('-m')) made = { ...(made as object), problems: [{ kind: 'ambiguous', note: 'Still two readings.' }] };
        const said = made instanceof Said ? { text: made.text, citations: made.citations, codeRuns: made.codeRuns } : { text: JSON.stringify(made), json: made, citations: [], codeRuns: 0 };
        return [r.id, { id: r.id, step: r.step, model: r.model, at: '2026-11-21T00:00:00.000Z', outcome: 'ok', ...said, usage: NO_USAGE, batch: false, cost: 0 }];
      }));
    };
    const { runs } = await makeDrafts(slots, all, { ...whole, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    expect(by.t01!.ended).toEqual({ stage: 'second-look', reason: 'Mended once, and then ruled ambiguous: By rule.' });
    expect(by.b01!.outcome).toBe('passed');
    expect(asked['second-look']!.map((r) => r.id)).toEqual(['second-t01', 'second-b01', 'second-t01-m', 'second-b01-m']);
  }, 60_000);

  it('settles the time itself: two checks that find a question far too slow drop it, and one is a remark', async () => {
    const { send, asked } = sender({ slow: new Set(['t01', 'b01']), second: { slow: new Set(['t01']) } });
    const { runs } = await makeDrafts(slots, all, { ...whole, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    expect(by.t01!.ended).toEqual({ stage: 'solve', reason: 'Too long for the time: 2 checks put it at about 90 and 90 seconds, and 5 are allowed.' });
    expect(by.b01!).toMatchObject({ outcome: 'passed', doubts: [], remarks: ['One check thought it needs about 90 seconds; 20 are allowed.'] });
    expect(asked['second-look']).toBeUndefined();
  }, 60_000);

  it('gives a clean question the second look when it is picked for a spot check, and drops it if the key is wrong', async () => {
    const { send, asked } = sender({ solverFlags: new Set(['b05']), ruling: { t02: 'key wrong' } });
    const { runs } = await makeDrafts(slots, all, { ...whole, send, spotCheck: (s) => ['t02', 't03', 'b05'].includes(s.id) });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    expect(asked['second-look']!.map((r) => r.id)).toEqual(['second-t02', 'second-t03', 'second-b05']);
    expect(asked['second-look']![0]!.user).toContain('This is a spot check.');
    expect(by.t02!).toMatchObject({ outcome: 'ended', spotCheck: true });
    expect(by.t03!).toMatchObject({ outcome: 'passed', spotCheck: true });
    // One that is doubted goes there anyway, and is no measure of the clean ones.
    expect(by.b05!.spotCheck).toBeUndefined();
  }, 60_000);

  it('asks once for a shorter version of a sound draft that runs long, and keeps it only if it is sound and shorter', async () => {
    const { send, asked } = sender({ wordy: { t03: 'sound', b01: 'broken', b05: 'long' } });
    const { runs } = await makeDrafts(slots, all, { ...whole, send });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    const shorten = asked.repair!.filter((r) => r.id.startsWith('shorten-'));
    expect(shorten.map((r) => r.id)).toEqual(expect.arrayContaining(['shorten-t03', 'shorten-b01']));
    expect(shorten[0]!.user).toMatch(/The stem has \d+ words, and half of the official questions of this kind have \d+ or fewer/);
    expect(by.t03!).toMatchObject({ outcome: 'passed', shortened: true, repaired: false });
    expect(by.t03!.written!.draft.question.stem).not.toContain('said again');
    // A shorter draft that breaks a rule, or is no shorter, is thrown away and the first one stands.
    for (const id of ['b01', 'b05']) {
      expect(by[id]!.shortened, id).toBeUndefined();
      expect(by[id]!.outcome).toBe('passed');
      expect(by[id]!.written!.draft.question.stem).toContain('said again');
      expect(by[id]!.checks.style).toMatchObject({ passed: true, textHash: questionHash(by[id]!.written!.draft.question) });
    }
    // A list question is as long as its list.
    expect(shorten.some((r) => /shorten-(b02|b03)/.test(r.id))).toBe(false);
    // Stage B's trials measured the flow without this, and still run it so.
    const plain = sender({ wordy: { t03: 'sound' } });
    await makeDrafts(slots, models, { ...base, send: plain.send });
    expect(plain.asked.repair).toBeUndefined();
  }, 60_000);

  it('starts at the writing where the idea is chosen beforehand', async () => {
    const { send, asked } = sender({});
    const start = new Map([['t01', { answer: 'A spare', fact: 'A spare fact about cells.', cue: 'By its cue.' }]]);
    const { runs } = await makeDrafts(slots.slice(0, 3), all, { ...whole, send, start });
    expect(asked.ideas!.map((r) => r.id).sort()).toEqual(['ideas-b01', 'ideas-t02']);
    expect(asked.write![0]!.user).toContain('Fact tested: A spare fact about cells.');
    expect(runs[0]!).toMatchObject({ outcome: 'passed', ideas: [], chosen: { answer: 'A spare' } });
  }, 60_000);

  it('asks for the ideas of a few slots of a round as the whole round would, so that it need not ask again', async () => {
    const pair = [slot('t01'), slot('b01'), slot('t07')];
    const some = sender({});
    const { runs } = await makeDrafts(pair.slice(0, 2), all, { ...whole, send: some.send, round: pair });
    const every = sender({});
    await makeDrafts(pair, all, { ...whole, send: every.send });
    // t01 and t07 share a topic, so the whole round asks for them together.
    const byId = (rs: ModelRequest[]) => rs.map((r) => [r.id, r.user]).sort();
    expect(some.asked.ideas!.map((r) => r.id).sort()).toEqual(['ideas-b01', 'ideas-t01-t07']);
    expect(byId(some.asked.ideas!)).toEqual(byId(every.asked.ideas!));
    expect(runs.map((r) => [r.slot.id, r.outcome])).toEqual([['t01', 'passed'], ['b01', 'passed']]);
    expect(some.asked.write!.map((r) => r.id)).toEqual(['write-t01', 'write-b01']);
  }, 60_000);

  it('has the ideas of a slot with an aim rated by the model on this computer, and writes the nearest', async () => {
    const { send, asked } = sender({ idea: () => 'new', ideaRating: (_s, n) => [4, 5, 2][n - 1]! });
    const aim = (s: Slot) => (s.kind === 'tossup' ? 2 : undefined);
    const { runs, costs } = await makeDrafts(slots, { ...all, ideaRater: LOCAL_MODEL }, { ...whole, send, aim });
    const by = Object.fromEntries(runs.map((r) => [r.slot.id, r]));
    // Only the toss-ups have an aim. Each of their three ideas is rated, and the third is the easy one.
    expect(asked['idea-rate']!.map((r) => r.id)).toEqual(['t01', 't02', 't03', 't05'].flatMap((s) => [1, 2, 3].map((n) => `ir-${s}-${n}`)));
    expect(asked['idea-rate']!.every((r) => r.model === LOCAL_MODEL && r.user.startsWith('TOSS-UP, planned and not written yet'))).toBe(true);
    expect(by.t01!.chosen!.answer).toBe('Answer 3 of slot t01');
    expect(by.t01!.ideas.map((i) => i.rating)).toEqual([4, 5, 2]);
    expect(by.b01!.chosen!.answer).toBe('Answer 1 of slot b01');
    expect(costs['idea-rate']).toMatchObject({ model: LOCAL_MODEL, calls: 12 });
    // A slot that insists takes nothing from the wrong side of its aim, and falls out to be asked again.
    const strict = await makeDrafts(slots.slice(0, 3), { ...all, ideaRater: LOCAL_MODEL }, { ...whole, send: sender({ idea: () => 'new', ideaRating: (s, n) => (s === 't02' ? 2 : [2, 3, 5][n - 1]!) }).send, aim: (s) => (s.kind === 'tossup' ? 4 : undefined), insist: () => true });
    const [t01, , t02] = strict.runs;
    expect(t01!.ideas.map((i) => i.dropped)).toEqual(['Rated 2, and this slot wants 4.', undefined, undefined]);
    expect([t01!.chosen!.answer, t01!.spare!.answer]).toEqual(['Answer 2 of slot t01', 'Answer 3 of slot t01']);
    expect(t02!.ended).toEqual({ stage: 'idea-rate', reason: 'No idea that is left is as hard, or as easy, as this slot wants.' });
    expect([[1, 2], [4, 2], [3, 2], [2, 3], [3, 4], [null, 4], [null, 2]].map(([r, a]) => offAim(r!, a!))).toEqual([false, true, false, true, false, false, false]);
    // Without a model to rate them the aim is left alone.
    const plain = sender({ idea: () => 'new' });
    expect((await makeDrafts(slots, all, { ...whole, send: plain.send, aim })).runs[0]!.chosen!.answer).toBe('Answer 1 of slot t01');
    expect(plain.asked['idea-rate']).toBeUndefined();
  }, 60_000);

  it('takes a question a person has worded straight to the checks, and rewrites nothing in it', async () => {
    const { send, asked } = sender({});
    const words = (id: string, stem: string, answer: string) => ({ draft: { question: { kind: 'tossup' as const, subject: 'biology' as const, format: 'short_answer' as const, stem, answer, accept: [], reject: [] }, level: 'HS' as const, form: 'short_answer' as const }, why: 'By rule.', whyNot: [], working: '', timeTied: false, problem: '', id });
    const given = new Map([
      ['t01', words('t01', 'What single word names the zebra alphat01 betat01 gammat01 of slot t01?', 'ZEDT01')],
      ['t03', words('t03', 'What law of reflection says that the angle of reflection equals the angle of incidence?', 'LAW OF REFLECTION')],
    ]);
    const { runs } = await makeDrafts([slot('t01'), slot('t03'), slot('b01')], all, { ...whole, send, given });
    const [sound, broken, usual] = runs;
    expect(sound).toMatchObject({ outcome: 'passed', ideas: [], repaired: false });
    expect(sound!.written!.draft.question.stem).toBe('What single word names the zebra alphat01 betat01 gammat01 of slot t01?');
    expect(Object.keys(sound!.checks).sort()).toEqual(['difficulty', 'original', 'solve', 'solve-2', 'source', 'style']);
    // What breaks a house rule goes back to the person as it is: no repair, and no paid check.
    expect(broken!.ended).toEqual({ stage: 'style', reason: 'answer-given-away' });
    expect(usual!.outcome).toBe('passed');
    expect(asked.ideas!.map((r) => r.id)).toEqual(['ideas-b01']);
    expect(asked.write!.map((r) => r.id)).toEqual(['write-b01']);
    expect(asked.repair).toBeUndefined();
    expect(asked.solve!.map((r) => r.id)).toEqual(['solve-t01', 'solve-b01']);
  }, 60_000);

  it('has the writer make a change a reviewer asked for in a note', async () => {
    const { send, asked } = sender({ wordy: { t01: 'sound' } });
    const question: QuestionText = { kind: 'tossup', subject: 'biology', format: 'short_answer', stem: 'What was it before?', answer: 'BEFORE', accept: [], reject: [] };
    const start = new Map([['t01', { answer: 'Before', fact: 'The fact it tests.', cue: 'Its cue.' }]]);
    const { runs } = await makeDrafts([slot('t01', { form: 'multiple_choice', letter: 'Z' })], all, { ...whole, send, start, change: new Map([['t01', { question, note: 'Make it multiple choice.' }]]) });
    expect(asked.write!.map((r) => [r.id, r.step])).toEqual([['write-t01', 'change']]);
    expect(asked.write![0]!.user).toContain('<what_the_reviewer_asks>\nMake it multiple choice.');
    expect(runs[0]!).toMatchObject({ outcome: 'passed' });
    expect(runs[0]!.written!.draft.question).toMatchObject({ format: 'multiple_choice', answerLetter: 'Z' });
    // Its length is the reviewer's business.
    expect(asked.repair).toBeUndefined();
  }, 60_000);

  it('refuses an Energy slot with no news item, and checkers that are kin', async () => {
    const { send, asked } = sender({});
    await expect(makeDrafts([slot('t04', { subject: 'energy', topic: 'energy.solar' })], all, { ...whole, send })).rejects.toThrow(/Energy slot t04 has no news item/);
    await expect(makeDrafts([slot('t04', { subject: 'energy', topic: 'energy.solar', newsId: 'lost' })], all, { ...whole, send })).rejects.toThrow(/no news item/);
    const but = (more: Partial<NonNullable<FlowModels['full']>>) => makeDrafts(slots, { ...all, full: { ...all.full!, ...more } }, { ...whole, send });
    await expect(but({ recompute: 'claude-sonnet-5-6' })).rejects.toThrow(/recomputation must not be done by the writer/);
    await expect(but({ secondLook: 'claude-sonnet-5-6' })).rejects.toThrow(/second look must not/);
    await expect(but({ secondSolver: 'claude-opus-5-5' })).rejects.toThrow(/second solver must be of another family than the first/);
    // The source check may be a newer model of the writer's family, by the user's decision, and never the writer itself.
    await expect(but({ source: 'claude-sonnet-5-5' })).rejects.toThrow(/source check must not be done by the writer itself/);
    await expect(makeDrafts(slots, all, { ...whole, sources: undefined, send })).rejects.toThrow(/source lists/);
    expect(asked).toEqual({});
  });
});
