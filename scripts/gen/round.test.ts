import Ajv2020 from 'ajv/dist/2020';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readNsbJson } from '../../src/core/nsbjson';
import type { Slot } from './types';
import { scripted, standIn, type Script } from './trials/standin';

// Everything a run keeps goes to a throwaway bank folder: it has to be named before anything loads ledger.ts.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-round-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));
const { BANK_DIR, readLedger, releaseBlockers } = await import('./ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { anotherTopic, easierForm, main, planRun, spareSlots } = await import('./round');
const { loadNews, NEWS_AREAS, saveNews, topicOfArea } = await import('./news');
const { loadLabs } = await import('./labs');
const { libraryBuilt, loadLibrary } = await import('./library');
const { loadProfile } = await import('./profile');
const { loadTopicCounts, planRound } = await import('./plan');
const { questionHash } = await import('./hash');
const { card, reviewCounts, withDecisions } = await import('./review');
const { ownQuestions, usedNews } = await import('./bank');
const { roundPacket } = await import('./packet');

const names = loadLabs().labs.map((l) => l.name);
/** Items enough for two rounds and many refills, on every area and from nine labs. */
const items = Array.from({ length: 60 }, (_, i) => {
  const area = NEWS_AREAS[i % NEWS_AREAS.length]!.id;
  return { id: `item-${String(i).padStart(2, '0')}`, lab: names[i % 9]!, date: `2026-11-${String(1 + (i % 28)).padStart(2, '0')}`, url: `https://www.ornl.gov/news/item-${i}`, title: `Item ${i}`, summary: 'Scientists tested a thing. It worked by rule.', topic: topicOfArea(area), area };
});

const profile = loadProfile();
const context = { checks: { profile, labs: loadLabs() } };
const options = { name: 'test-1', level: 'HS' as const, tier: 'late' as const, rounds: 2, seed: 301 };

describe('the plan of a run', () => {
  const plan = planRun(options, items, new Set(['item-00']), context, '2026-12-22');
  const energy = plan.rounds.flatMap((r) => [...r.slots, ...r.spares]).filter((s) => s.subject === 'energy');

  it('has two whole rounds, each with a spare for every category, and never the same plan item twice', () => {
    expect(plan.rounds.map((r) => [r.round, r.slots.length, r.spares.length])).toEqual([[1, 46, 6], [2, 46, 6]]);
    const ids = plan.rounds.flatMap((r) => [...r.slots, ...r.spares]).map((s) => s.id);
    expect(new Set(ids).size).toBe(104);
    expect(ids[0]).toBe('1t01');
    // Between them the rounds have a spare toss-up and a spare bonus of each category.
    expect(new Set(plan.rounds.flatMap((r) => r.spares).map((s) => `${s.subject}/${s.kind}`)).size).toBe(12);
    expect(planRun(options, items, new Set(['item-00']), context, '2026-12-22')).toEqual(plan);
  });

  it('makes no spare for a category that has an approved one in the bank', () => {
    const stocked = planRun(options, items, new Set(['item-00']), context, '2026-12-22', new Set(['biology', 'energy']));
    expect(stocked.rounds.map((r) => r.spares.map((s) => s.subject))).toEqual([['chemistry', 'earth_space', 'math', 'physics'], ['chemistry', 'earth_space', 'math', 'physics']]);
    // The rounds themselves are planned as they would have been.
    expect(stocked.rounds[0]!.slots.map((s) => [s.id, s.topic, s.form])).toEqual(plan.rounds[0]!.slots.map((s) => [s.id, s.topic, s.form]));
  });

  it('gives every Energy slot an item of its own, and no used one', () => {
    expect(energy).toHaveLength(14);
    expect(new Set(energy.map((s) => s.newsId)).size).toBe(14);
    expect(energy.some((s) => s.newsId === 'item-00' || !s.newsId)).toBe(false);
  });
});

describe('a slot that has to be asked again', () => {
  const slot = (more: Partial<Slot>): Slot => ({ id: '1t02', level: 'HS', tier: 'late', kind: 'tossup', subject: 'chemistry', form: 'short_answer', skill: 'recall', topic: 'chemistry.organic', ...more });
  it('gets an easier form, with the key on the letter used least', () => {
    const letters = new Map([['W', 3], ['X', 1], ['Y', 2], ['Z', 2]] as const);
    expect(easierForm(slot({ form: 'rank' }), letters)).toEqual({ form: 'short_answer' });
    expect(easierForm(slot({ form: 'multiple_choice', letter: 'W' }), letters)).toEqual({ form: 'short_answer' });
    expect(easierForm(slot({}), letters)).toEqual({ form: 'multiple_choice', letter: 'X' });
    expect(easierForm(slot({ skill: 'computation' }), letters)).toEqual({ form: 'short_answer' });
  });
  it('then moves to a topic with room that was not tried', () => {
    const counts = loadTopicCounts('HS');
    const next = anotherTopic(slot({}), [slot({ id: 'a', topic: 'chemistry.bonding-structure' }), slot({ id: 'b', topic: 'chemistry.bonding-structure' })], new Set(['chemistry.organic']), counts);
    expect(next).toMatch(/^chemistry\./);
    expect(['chemistry.organic', 'chemistry.bonding-structure']).not.toContain(next);
  });
  it('has spares drawn from another plan, on topics the round has room for', () => {
    const draw = (seed: number) => planRound({ level: 'HS', tier: 'late', seed, profile, topicCounts: loadTopicCounts('HS') }).slots;
    const slots = draw(5);
    const spares = spareSlots(1, slots, draw(1005));
    expect(spares).toHaveLength(6);
    for (const s of spares) expect(slots.filter((x) => x.topic === s.topic).length, s.topic).toBeLessThan(2);
  });
});

describe.skipIf(!libraryBuilt())('rounds made without the API', () => {
  beforeAll(() => {
    saveNews(items);
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterAll(() => void vi.restoreAllMocks());

  /** Two in five are rated 3 and the rest 2 or 4, so that a round averages about what DOE's do. */
  const rating = (slot: string) => [2, 3, 2, 3, 2, 4, 2, 3, 2, 3][Number(slot.replace(/\D/g, '')) % 10]!;
  const troubled: Script = {
    rating,
    idea: (slot, n) => (slot === '1t03' ? 'same' : n === 1 ? 'same' : n === 2 ? 'related' : 'new'),
    textRepeats: new Set(['1b02']),
    brokenTwice: new Set(['1t15']),
    solverWrong: new Set(['1t01', '2b01']),
    second: { wrong: new Set(['1b07']), slow: new Set(['1t05']) },
    slow: new Set(['1t05']),
    source: { '2t02': 'not found' },
    ruling: { '1t01': 'key wrong', '1b07': 'key right', '2b01': 'ambiguous' },
  };
  // Trouble comes only to a slot's first try: its next ideas, and its next draft, are sound.
  const ideasAsked = new Map<string, number>();
  const drafted = new Map<string, number>();
  const count = (map: Map<string, number>, slot: string) => map.set(slot, (map.get(slot) ?? 0) + 1);
  const bad = scripted(troubled);
  const good = scripted({ rating });
  const api = standIn((user, system, params) => {
    const slot = /\bslot (\d+s?[tb]\d+)\b/.exec(user)?.[1] ?? '';
    const proposing = system.includes('proposing ideas');
    if (proposing) for (const line of /<slots>\n([\s\S]*?)\n<\/slots>/.exec(user)![1]!.split('\n')) count(ideasAsked, line.split(':')[0]!);
    const writing = system.includes('you write the question out in full');
    if (writing && !user.includes('<your_draft>')) count(drafted, slot);
    const judgingAnIdea = /^<draft>\nAnswer: /.test(user);
    const again = proposing ? false : ((judgingAnIdea ? ideasAsked : drafted).get(slot) ?? 0) > 1;
    return (again ? good : bad)(user, system, params);
  });
  const args = (name: string, ...more: string[]) => ['--name', name, '--rounds', '2', '--seed', '301', ...more];
  type Kept = { summary: Awaited<ReturnType<typeof main>>; records: ReturnType<typeof readLedger> };
  let first: Kept;

  it('fills both rounds, filling again what falls out, and puts every question in the ledger', async () => {
    const summary = await main(args('test-1', '--budget', '30'), api);
    const records = readLedger();
    first = { summary, records };
    expect(summary.rounds.map((r) => [r.placed, r.of])).toEqual([[46, 46], [46, 46]]);
    expect(summary.kept.placed).toBe(92);
    expect(summary.kept.spares).toBeGreaterThanOrEqual(12);
    const placed = records.filter((r) => r.status === 'placed');
    expect(placed).toHaveLength(92);
    expect(new Set(placed.map((r) => `${r.place!.round}/${r.place!.slot}`)).size).toBe(92);
    // Every placed question lacks only a person's approval.
    for (const r of placed) expect(releaseBlockers(r), `${r.id} ${r.slot!.id}`).toEqual(['No person has approved it.']);
    // What failed is there too, with the step and the reason.
    const ended = Object.fromEntries(records.filter((r) => r.status === 'rejected').map((r) => [r.slot!.id, r.ended!.step]));
    expect(ended).toMatchObject({ '1b02': 'text-screen', '1t15': 'style', '1t01': 'second-look', '1t05': 'solve' });
    expect(records.find((r) => r.status === 'rejected' && r.slot!.id === '1t01')!.ended!.reason).toBe('The key is wrong: By rule.');
    // A mended question keeps the words it had before, and its checks are on the new ones.
    const mended = records.find((r) => r.before && r.slot!.id === '2b01')!;
    expect(mended.status).toBe('placed');
    expect(mended.before!.question.stem).not.toBe(mended.question.stem);
    for (const check of Object.values(mended.checks)) expect(check!.textHash).toBe(questionHash(mended.question));
  }, 240_000);

  it('uses each news item for one question’s slot, and every Energy question has its dated source', () => {
    const energy = first.records.filter((r) => r.slot!.subject === 'energy' && r.status !== 'rejected');
    expect(energy.length).toBeGreaterThanOrEqual(12);
    expect(new Set(energy.map((r) => r.slot!.newsId)).size).toBe(energy.length);
    for (const r of energy) {
      const item = items.find((i) => i.id === r.slot!.newsId)!;
      expect(r.sources[0]).toMatchObject({ url: item.url, published: item.date });
      expect(r.question.stem).toContain(item.lab);
    }
    expect(usedNews(first.records).size).toBeGreaterThanOrEqual(12);
    expect(usedNews(first.records, 'test-1').size).toBe(0);
  });

  it('writes packets that are valid NSB-JSON, say they wait for review, and carry each bank id', () => {
    const dir = path.join(bank, 'rounds', 'test-1');
    expect(readdirSync(dir).sort()).toEqual(['review.html', 'summary.json', 'test-1-1.nsb.json', 'test-1-2.nsb.json']);
    const ajv = new Ajv2020({ strict: false, validateFormats: false });
    const valid = ajv.compile(JSON.parse(readFileSync(path.resolve('schema/nsb-json.schema.json'), 'utf8')) as object);
    for (const n of [1, 2]) {
      const text = readFileSync(path.join(dir, `test-1-${n}.nsb.json`), 'utf8');
      const doc = readNsbJson(text);
      expect(valid(JSON.parse(text)), JSON.stringify(valid.errors)).toBe(true);
      if (doc.kind !== 'question-set') throw new Error('not a set');
      expect(doc.set.rounds[0]!.pairs).toHaveLength(23);
      expect(doc.set.title).toMatch(/^Rebound practice round in NSB format, .*waiting for review/);
      const q = doc.set.rounds[0]!.pairs[3]!.tossup as unknown as { 'x-rebound': { id: string; status: string; sources: unknown[] }; source: { credit: string } };
      expect(q['x-rebound']).toMatchObject({ id: expect.stringMatching(/^rb-hs-\d{6}$/), status: 'waiting for a person' });
      expect(q.source.credit).toMatch(/written and fact-checked by AI, and NOT yet reviewed by a person\. Not an official/);
    }
  });

  it('comes to the same rounds again for nothing, with the same ids', async () => {
    const calls = api.calls;
    // A finished run is not gone over by accident: its rounds may be with a reviewer.
    await expect(main(args('test-1', '--budget', '30'), api)).rejects.toThrow(/is finished.*--repeat/s);
    const summary = await main(args('test-1', '--budget', '30', '--repeat'), api);
    expect(api.calls).toBe(calls);
    expect(summary).toEqual(first.summary);
    const strip = (rs: Kept['records']) => rs.map((r) => ({ id: r.id, status: r.status, place: r.place, stem: r.question.stem }));
    expect(strip(readLedger())).toEqual(strip(first.records));
    // Asked for something else under the same name, it says so.
    await expect(main(['--name', 'test-1', '--seed', '5', '--repeat'], api)).rejects.toThrow(/was planned as 2 HS late round\(s\) from seed 301/);
  }, 240_000);

  it('says nothing of what the questions are about in its summary', () => {
    const text = JSON.stringify(first.summary);
    expect(text).not.toMatch(/slot \d|ZED|Rightname|item-\d/);
    expect(first.summary.fellOut).toMatchObject({ 'text-screen': 1, style: 1, 'second-look': 1, solve: 1 });
    expect(first.summary.cost.stages['solve-2']!.model).toMatch(/^qwen/);
    expect(first.summary.cost.stages['solve-2']!.cost).toBe(0);
    // 1t01 and 2b01 were doubted by the first solver alone, 1b07 by the second alone, and 2t02 had no source.
    expect(first.summary.doubtsBy.solve).toEqual({ all: { questions: 2, upheld: 0, mended: 1, dropped: 1 }, alone: { questions: 2, upheld: 0, mended: 1, dropped: 1 } });
    expect(first.summary.doubtsBy['solve-2'].alone).toEqual({ questions: 1, upheld: 1, mended: 0, dropped: 0 });
    expect(first.summary.doubtsBy.source.alone).toMatchObject({ questions: 1, upheld: 1 });
  });

  it('tries a few pairs without touching the ledger, and stops at the limit with what is done kept', async () => {
    const before = readFileSync(path.join(bank, 'bank', 'ledger.jsonl'), 'utf8');
    const small = await main(args('test-2', '--pairs', '2', '--budget', '30'), api);
    expect(small.rounds.map((r) => [r.placed, r.of])).toEqual([[4, 4]]);
    expect(readFileSync(path.join(bank, 'bank', 'ledger.jsonl'), 'utf8')).toBe(before);
    expect(existsSync(path.join(bank, 'rounds', 'test-2'))).toBe(false);
    // Its questions can be read all the same.
    const text = readFileSync(path.join(bank, 'runs', 'test-2', 'first-pairs.txt'), 'utf8');
    expect(text.match(/^Round 1 · (Toss-up|Bonus) \d+ · rb-hs-/gm)).toHaveLength(4);
    expect(text).toContain('ANSWER: ');
    await expect(main(args('test-3', '--pairs', '2', '--budget', '0.01'), api)).rejects.toThrow(/limit/);
  }, 120_000);

  it('makes one round, with a plan of its own, when only a name is given', async () => {
    for (const name of ['week-1', 'week-2']) await main(['--name', name, '--pairs', '1', '--budget', '30'], api);
    const planOf = (name: string) => JSON.parse(readFileSync(path.join(bank, 'runs', name, 'plan.json'), 'utf8')) as { seed: number; rounds: Array<{ slots: Slot[] }> };
    const [one, two] = [planOf('week-1'), planOf('week-2')];
    expect([one.rounds.length, two.rounds.length]).toEqual([1, 1]);
    expect(one.seed).not.toBe(two.seed);
    expect(one.rounds[0]!.slots.map((s) => `${s.topic}/${s.form}`)).not.toEqual(two.rounds[0]!.slots.map((s) => `${s.topic}/${s.form}`));
  }, 60_000);

  it('screens a later run against what this one kept, and gives it none of its news', async () => {
    const own = ownQuestions(readLedger());
    expect(own.length).toBe(first.summary.kept.placed + first.summary.kept.spares);
    await main(args('test-4', '--pairs', '4', '--budget', '30'), api);
    const plan = JSON.parse(readFileSync(path.join(bank, 'runs', 'test-4', 'plan.json'), 'utf8')) as { rounds: Array<{ slots: Slot[] }> };
    const used = usedNews(readLedger());
    expect(plan.rounds.flatMap((r) => r.slots).some((s) => s.newsId && used.has(s.newsId))).toBe(false);
    const asked = readFileSync(path.join(bank, 'runs', 'test-4', 'r1-p1', readdirSync(path.join(bank, 'runs', 'test-4', 'r1-p1')).find((d) => d.startsWith('text-screen'))!, 'replies.jsonl'), 'utf8');
    expect(asked.trim().split('\n').length).toBeGreaterThan(0);
    expect(loadNews()).toHaveLength(60);
  }, 120_000);

  it('takes a person’s decisions in the words they were made on, and then the round is approved', () => {
    const records = first.records;
    const round = records.filter((r) => r.place?.round === 'test-1-1');
    const decide = (r: (typeof records)[number], decision: 'approved' | 'change' | 'rejected' | 'unsure', note = '') => ({ id: r.id, rev: r.rev, hash: questionHash(r.question), decision, seconds: 60, note });
    const file = { review: 'test-1', by: 'A reader', savedAt: '2026-12-23T10:00:00.000Z', decisions: round.map((r) => decide(r, 'approved')) };
    const all = withDecisions(records, file);
    expect(all.refused).toEqual([]);
    expect(all.records.filter((r) => r.status === 'approved')).toHaveLength(46);
    const packet = roundPacket(all.records, 'test-1-1', 'round 1');
    expect(packet.set.title).not.toMatch(/waiting/);
    // The person read them for their wording, and the label claims no more than that.
    expect(packet.set.credit).toMatch(/fact-checked by AI, with its wording reviewed by a person/);
    expect(JSON.stringify(packet)).toContain('"reviewer":"A reader"');
    // A change that is asked for holds the question back, a rejection takes it out, and other words are refused.
    const some = withDecisions(records, { ...file, decisions: [decide(round[0]!, 'change', 'Say which acid.'), decide(round[1]!, 'rejected', 'Too obscure.'), { ...decide(round[2]!, 'approved'), hash: 'other words' }, { ...decide(round[3]!, 'approved'), id: 'rb-hs-999999' }, decide(round[4]!, 'change')] });
    const by = new Map(some.records.map((r) => [r.id, r]));
    expect(by.get(round[0]!.id)).toMatchObject({ status: 'placed', review: { decision: 'change', note: 'Say which acid.' } });
    expect(releaseBlockers(by.get(round[0]!.id)!)).toEqual(['No person has approved it.']);
    expect(by.get(round[1]!.id)).toMatchObject({ status: 'rejected', ended: { step: 'review', reason: 'Too obscure.' } });
    expect(some.refused).toEqual([{ id: round[2]!.id, why: 'its words have changed since' }, { id: 'rb-hs-999999', why: 'it is not in the ledger' }, { id: round[4]!.id, why: 'it does not say what should change' }]);
    expect(roundPacket(some.records, 'test-1-1', 'round 1').set.title).toMatch(/waiting/);
    expect(reviewCounts({ ...file, decisions: file.decisions.slice(0, 10) })).toEqual({ questions: 10, approved: 10, change: 0, rejected: 0, unsure: 0, minutes: 10, medianSeconds: 60 });
    expect(() => withDecisions(records, { ...file, by: ' ' })).toThrow(/who made them/);
  });

  it('shows the reviewer what today’s rules say of a question, besides what was found when it was written', () => {
    const record = first.records.find((r) => r.status === 'placed' && r.question.format === 'short_answer' && r.slot!.skill === 'recall')!;
    const told = { ...record, question: { ...record.question, stem: 'What law of reflection says that the angle of reflection equals the angle of incidence?', answer: 'LAW OF REFLECTION' }, remarks: ['A note.'] };
    const lines = card(told, 'Round 1', () => undefined, { profile, labs: loadLabs() }).checks;
    expect(lines).toContainEqual({ what: 'House style', mark: 'doubt', text: expect.stringContaining('own words say its answer') });
    expect(lines).toContainEqual({ what: 'Remark', mark: 'note', text: 'A note.' });
    expect(card(told, 'Round 1', () => undefined).checks.some((l) => l.text.includes('own words say its answer'))).toBe(false);
  });

  it('shows the reviewer every question as data, and no question can break out of the page', () => {
    const page = readFileSync(path.join(bank, 'rounds', 'test-1', 'review.html'), 'utf8');
    const data = JSON.parse(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/.exec(page)![1]!) as { groups: Array<{ label: string; cards: Array<{ id: string; stem: string; answer: string; checks: Array<{ what: string }>; hash: string; closest: unknown[] }> }> };
    expect(data.groups.map((g) => [g.label, g.cards.length])).toEqual([['Round 1', 46], ['Round 2', 46], ['Spares', first.summary.kept.spares]]);
    const card = data.groups[0]!.cards[0]!;
    const record = first.records.find((r) => r.id === card.id)!;
    expect(card.hash).toBe(questionHash(record.question));
    expect(card.checks.map((c) => c.what)).toEqual(expect.arrayContaining(['First solver', 'Second solver']));
    // Toss-ups and bonuses by turns, in reading order.
    expect(data.groups[0]!.cards.slice(0, 4).map((c) => first.records.find((r) => r.id === c.id)!.place!.slot)).toEqual(['t01', 'b01', 't02', 'b02']);
    expect(page).not.toMatch(/https?:\/\/[^"'\s]*\.(js|css)/);
    expect(loadLibrary().length).toBeGreaterThan(0);
  });
});
