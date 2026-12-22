import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readNsbJson } from '../../src/core/nsbjson';
import { scripted, standIn } from './trials/standin';
import type { BankRecord, QuestionEdit } from './types';

// Everything a run keeps goes to a throwaway bank folder: it has to be named before anything loads ledger.ts.
const bank = mkdtempSync(path.join(tmpdir(), 'rebound-revise-'));
process.env.REBOUND_BANK = bank;
afterAll(() => rmSync(bank, { recursive: true, force: true }));
const { BANK_DIR, NOT_APPROVED, readLedger, releaseBlockers, writeLedger } = await import('./ledger');
if (BANK_DIR !== bank) throw new Error('The bank folder was fixed before this test redirected it: a static import here loads ledger.ts.');

const { main: makeRun } = await import('./round');
const { asksForChoices, changeSlots, main: revise, withPlaces } = await import('./revise');
const { withDecisions, wordsOf } = await import('./review');
const { loadNews, NEWS_AREAS, saveNews, topicOfArea } = await import('./news');
const { loadLabs } = await import('./labs');
const { libraryBuilt } = await import('./library');
const { questionHash } = await import('./hash');

const names = loadLabs().labs.map((l) => l.name);
const items = Array.from({ length: 60 }, (_, i) => {
  const area = NEWS_AREAS[i % NEWS_AREAS.length]!.id;
  return { id: `item-${String(i).padStart(2, '0')}`, lab: names[i % 9]!, date: `2026-11-${String(1 + (i % 28)).padStart(2, '0')}`, url: `https://www.ornl.gov/news/item-${i}`, title: `Item ${i}`, summary: 'Scientists tested a thing. It worked by rule.', topic: topicOfArea(area), area };
});

describe('a note that asks for choices', () => {
  it('is told from other notes', () => {
    for (const note of ['Make this multiple choice', 'better as Multiple-Choice?', 'MCQ please']) expect(asksForChoices(note), note).toBe(true);
    for (const note of ['Give more context.', 'What choice is meant?', 'Split into multiple sentences']) expect(asksForChoices(note), note).toBe(false);
  });
});

describe('what the flow is given for a change', () => {
  const asked = (question: Partial<BankRecord['question']>, edit?: Partial<QuestionEdit>) => {
    const q = { kind: 'tossup', subject: 'math', format: 'short_answer', stem: 'A square has sides of length 3. What is its area?', answer: '9', accept: [], reject: [], ...question } as BankRecord['question'];
    const r = { id: 'a', level: 'HS', slot: { id: '1t01', level: 'HS', tier: 'late', kind: 'tossup', subject: 'math', form: q.format, skill: 'computation', topic: 'math.geometry', letter: 'W' }, question: q, sources: [], reasons: { why: 'Square it.', whyNot: [], working: '3 squared is 9.' }, review: { decision: 'change', by: 'A reader', at: '', note: 'x', ...(edit ? { edit: { ...wordsOf(q), ...edit } } : {}) } } as unknown as BankRecord;
    return changeSlots([r], [r]);
  };
  const said = (edit: Partial<QuestionEdit>) => asked({}, edit).given.get('a')!.working;
  it('keeps the writer’s explanation only while it explains the new words', () => {
    expect(said({ stem: 'What is the area of a square with sides of length 3?' })).toBe('3 squared is 9.');
    expect(said({ stem: 'A square has sides of length 6. What is its area?', answer: '36' })).toBe('');
    expect(said({ stem: 'A square has sides of length 3. What is its perimeter?', answer: '12' })).toBe('');
    // The answer in other words is the same answer.
    const { given } = asked({ stem: 'A curling stone slides from rough ice onto smooth ice. What happens to the friction on it?', answer: 'IT FALLS' }, { stem: 'A curling stone slides from rough ice onto smooth ice. Does the friction on it rise, fall or stay the same?', answer: 'FALL' });
    expect(given.get('a')!.why).toBe('Square it.');
  });
  it('has the writer leave the key on the letter it is on now, whatever the plan said', () => {
    const { slots } = asked({ format: 'multiple_choice', choices: { W: '9', X: '18', Y: '27', Z: '81' }, answerLetter: 'Y' });
    expect(slots[0]).toMatchObject({ form: 'multiple_choice', letter: 'Y' });
  });
});

describe('settling the places of several rounds', () => {
  const record = (id: string, round: string | null, slot = 't01', approved = true) => ({ id, status: round ? 'approved' : 'spare', ...(round ? { place: { round, slot } } : {}), review: { decision: approved ? 'approved' : 'unsure' } }) as unknown as BankRecord;
  const placed = (slot: string, id: string) => new Map([[slot, { id }]]) as unknown as Parameters<typeof withPlaces>[2];
  it('tells what each question took the place of, even one that has gone to another round', () => {
    const records = [record('a', 'x-1'), record('b', 'x-2'), record('c', null)];
    // b leaves round 2 for round 1, and the spare c takes its place.
    const one = withPlaces(records, 'x-1', placed('1t01', 'b'), records);
    const two = withPlaces(one.records, 'x-2', placed('2t01', 'c'), records);
    expect(one.moves).toEqual([{ slot: 't01', in: 'b', out: 'a', written: false }]);
    expect(two.moves).toEqual([{ slot: 't01', in: 'c', out: 'b', written: false }]);
    expect(two.records.map((r) => [r.id, r.status, r.place?.round])).toEqual([['a', 'spare', undefined], ['b', 'approved', 'x-1'], ['c', 'approved', 'x-2']]);
  });
});

describe.skipIf(!libraryBuilt())('a run put right after its review, without the API', () => {
  const api = standIn(scripted({ rating: (slot) => [2, 3, 2, 3, 2, 4, 2, 3, 2, 3][Number(slot.replace(/\D/g, '')) % 10] ?? 2 }));
  const printed: string[] = [];
  const by = (records: BankRecord[]) => new Map(records.map((r) => [r.id, r]));
  const cards = (page: string) => (JSON.parse(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/.exec(readFileSync(path.join(bank, 'rounds', 'rev', page), 'utf8'))![1]!) as { groups: Array<{ cards: Array<{ id: string; blocked: string[]; changed: { stem: string; note: string } | null; checks: Array<{ what: string; text: string }> }> }> }).groups.flatMap((x) => x.cards);
  /** The questions a person did not just approve, by what they did. */
  let chosen: Record<'typed' | 'broken' | 'noted' | 'lost' | 'lostEnergy' | 'unsure', BankRecord>;
  let spare: BankRecord;
  let reviewed: BankRecord[];

  beforeAll(async () => {
    saveNews(items);
    vi.spyOn(console, 'log').mockImplementation((line: string) => void printed.push(String(line)));
    await makeRun(['--name', 'rev', '--rounds', '1', '--seed', '301', '--budget', '30'], api);
    const records = readLedger();
    const placed = records.filter((r) => r.place).sort((a, b) => a.id.localeCompare(b.id));
    const spares = records.filter((r) => r.status === 'spare');
    const kin = (a: BankRecord) => (b: BankRecord) => a.question.subject === b.question.subject && a.question.kind === b.question.kind;
    const plain = placed.filter((r) => r.slot!.form === 'short_answer' && r.slot!.skill !== 'computation' && r.question.subject !== 'energy');
    // One is rejected that a spare can stand in for, and an Energy question that none can.
    spare = spares.find((s) => s.question.subject !== 'energy' && placed.some(kin(s)))!;
    const lost = placed.find(kin(spare))!;
    const lostEnergy = placed.find((r) => r.question.subject === 'energy' && !spares.some(kin(r)))!;
    const rest = plain.filter((r) => ![lost.id, lostEnergy.id].includes(r.id));
    chosen = { lost, lostEnergy, typed: rest[0]!, broken: rest[1]!, noted: rest[2]!, unsure: rest[3]! };
    const words = (r: BankRecord, more: Partial<QuestionEdit>): QuestionEdit => ({ ...wordsOf(r.question), ...more });
    const decide = (r: BankRecord, decision: 'approved' | 'change' | 'rejected' | 'unsure', note = '', edit?: QuestionEdit) => ({ id: r.id, rev: r.rev, hash: questionHash(r.question), decision, seconds: 20, note, ...(edit ? { edit } : {}) });
    const special = new Map([
      [chosen.typed.id, decide(chosen.typed, 'change', '', words(chosen.typed, { stem: chosen.typed.question.stem.replace('What single word names', 'What one word names') }))],
      [chosen.broken.id, decide(chosen.broken, 'change', 'My words.', words(chosen.broken, { stem: 'What law of reflection says that the angle of reflection equals the angle of incidence?', answer: 'LAW OF REFLECTION' }))],
      [chosen.noted.id, decide(chosen.noted, 'change', 'Make it multiple choice.')],
      [lost.id, decide(lost, 'rejected', 'Too obscure.')],
      [lostEnergy.id, decide(lostEnergy, 'rejected', 'Dull.')],
      [chosen.unsure.id, decide(chosen.unsure, 'unsure', 'Ask the coach.')],
    ]);
    const made = withDecisions(records, { review: 'rev', by: 'A reader', savedAt: '2026-12-23T10:00:00.000Z', decisions: [...placed, ...spares].map((r) => special.get(r.id) ?? decide(r, 'approved')) });
    expect(made.refused).toEqual([]);
    reviewed = made.records;
    writeLedger(reviewed);
  }, 120_000);
  afterAll(() => void vi.restoreAllMocks());

  it('says first, for nothing, what there is to do and which new words break a rule', async () => {
    const calls = api.calls;
    printed.length = 0;
    expect(await revise(['--name', 'rev', '--dry'], api)).toBeNull();
    const said = printed.join('\n');
    expect(said).toContain('3 questions to change: 2 in a person\'s words, 1 by the writer from a note.');
    expect(said).toContain(`${chosen.broken.id} would break a house rule, and goes back to the person before anything is paid for it: The question’s own words say its answer.`);
    expect(said).toMatch(/Round 1: .*1 places left to write for/);
    // Nothing is paid for the words that break a rule: a changed fact and a note come to 28 cents, and a new question to 25.
    expect(said).toContain('About $0.53');
    // A spare can be left in the bank, and then a question has to be written for the place it would have taken.
    expect(said).toMatch(new RegExp(`${chosen.lost.place!.slot} takes ${spare.id} \\(rated \\d, approved by A reader\\)`));
    printed.length = 0;
    // The flag can be given more than once.
    await revise(['--name', 'rev', '--dry', '--without', spare.id, '--without', spare.id], api);
    expect(printed.join('\n')).toMatch(/Round 1: .*2 places left to write for/);
    expect(printed.join('\n')).not.toContain(`takes ${spare.id}`);
    await expect(revise(['--name', 'rev', '--dry', '--without', chosen.typed.id], api)).rejects.toThrow(/is not one/);
    // The run was made with --budget 30, and remembers it.
    expect(said).toMatch(/About \$0\.\d\d, going by the rounds so far\.\nThe run has \$\d+\.\d\d left of its \$30\.00\./);
    expect(api.calls).toBe(calls);
    expect(readLedger()).toEqual(reviewed);
    await expect(revise(['--name', 'nobody'], api)).rejects.toThrow(/which run to put right/);
  }, 60_000);

  it('stops at its limit with the ledger untouched, and then goes on from there', async () => {
    const spent = readFileSync(path.join(bank, 'spend.jsonl'), 'utf8').trim().split('\n').reduce((a, l) => a + (JSON.parse(l) as { cost: number }).cost, 0);
    await expect(revise(['--name', 'rev', '--budget', String(spent + 0.05)], api)).rejects.toThrow(/limit/);
    expect(readLedger()).toEqual(reviewed);
    expect(existsSync(path.join(bank, 'rounds', 'rev', 'review-2.html'))).toBe(false);
  }, 60_000);

  it('puts the changes in, fills the places and asks the person to read only what is new', async () => {
    const report = (await revise(['--name', 'rev', '--budget', '30'], api))!;
    const after = by(readLedger());
    const now = (r: BankRecord) => after.get(r.id)!;

    // The words a person typed, under the same id, a revision up, with every check on the new words and the old ones kept.
    expect(now(chosen.typed)).toMatchObject({ rev: 2, status: 'placed', place: chosen.typed.place, earlier: [{ rev: 1, question: { stem: chosen.typed.question.stem }, review: { decision: 'change', by: 'A reader' } }] });
    expect(now(chosen.typed).question.stem).toMatch(/^What one word names/);
    expect(now(chosen.typed).review).toBeUndefined();
    for (const check of Object.values(now(chosen.typed).checks)) expect(check!.textHash).toBe(questionHash(now(chosen.typed).question));
    expect(releaseBlockers(now(chosen.typed))).toEqual([NOT_APPROVED]);
    // Words that break a house rule are kept for the person to mend, with the reason, and cannot go out.
    expect(now(chosen.broken)).toMatchObject({ rev: 2, status: 'placed', ended: { step: 'style', reason: expect.stringContaining('own words say its answer') } });
    expect(releaseBlockers(now(chosen.broken)).length).toBeGreaterThan(1);
    // A note is carried out by the writer.
    expect(now(chosen.noted)).toMatchObject({ rev: 2, status: 'placed', question: { format: 'multiple_choice' }, slot: { form: 'multiple_choice', id: chosen.noted.slot!.id } });
    expect(now(chosen.noted).question.answerLetter).toMatch(/^[WXYZ]$/);
    expect(report.changes).toEqual({ asked: 3, passed: expect.arrayContaining([chosen.typed.id, chosen.noted.id]), didNotPass: [{ id: chosen.broken.id, step: 'style' }], notMade: [] });

    // The approved spare has the rejected question's place, and is still approved.
    expect(now(chosen.lost).status).toBe('rejected');
    expect(now(spare)).toMatchObject({ status: 'approved', place: chosen.lost.place, rev: 1 });
    // The Energy place had no spare: a new question was written for it, from a news item no question has had.
    const fresh = [...after.values()].filter((r) => !reviewed.some((x) => x.id === r.id));
    const energy = fresh.find((r) => r.status === 'placed')!;
    expect(energy.place).toEqual(chosen.lostEnergy.place);
    expect(reviewed.some((r) => r.slot?.newsId === energy.slot!.newsId)).toBe(false);
    expect(items.some((i) => i.id === energy.slot!.newsId)).toBe(true);
    expect(releaseBlockers(energy)).toEqual([NOT_APPROVED]);
    expect(report.rounds[0]!.moves).toEqual(expect.arrayContaining([{ slot: chosen.lost.place!.slot, in: spare.id, out: null, written: false }, { slot: energy.place!.slot, in: energy.id, out: null, written: true }]));
    expect(report.rounds[0]!.empty).toEqual([]);

    // Everything else is as the person left it.
    const touched = new Set([chosen.typed, chosen.broken, chosen.noted, spare].map((r) => r.id));
    for (const r of reviewed) if (!touched.has(r.id)) expect(after.get(r.id), r.id).toEqual(r);

    // The second page has what is new and what the person was unsure of, and nothing they approved.
    const page = cards('review-2.html');
    expect(page.map((c) => c.id).sort()).toEqual([chosen.typed.id, chosen.broken.id, chosen.noted.id, chosen.unsure.id, energy.id].sort());
    expect(page.find((c) => c.id === chosen.typed.id)).toMatchObject({ blocked: [], changed: { stem: chosen.typed.question.stem } });
    expect(page.find((c) => c.id === chosen.noted.id)!.changed!.note).toBe('Make it multiple choice.');
    const broken = page.find((c) => c.id === chosen.broken.id)!;
    expect(broken.blocked).toContain('The "style" check failed.');
    expect(broken.checks.some((c) => c.what === 'The change that was asked for' && c.text.startsWith('It did not pass (style)'))).toBe(true);
    // The round is whole, and waits.
    const packet = readNsbJson(readFileSync(path.join(bank, 'rounds', 'rev', 'rev-1.nsb.json'), 'utf8'));
    if (packet.kind !== 'question-set') throw new Error('not a set');
    expect(packet.set.rounds[0]!.pairs.filter((p) => p.bonus)).toHaveLength(23);
    expect(packet.set.title).toMatch(/waiting for review/);
    // What it wrote down of itself says nothing of what a question is about.
    expect(readFileSync(path.join(bank, 'rounds', 'rev', 'revision-2.json'), 'utf8')).not.toMatch(/ZED|Rightname|slot \d|item-\d|reflection/);
  }, 120_000);

  it('has nothing to do a second time, and the run itself is not gone over again', async () => {
    const calls = api.calls;
    expect(await revise(['--name', 'rev', '--budget', '30'], api)).toBeNull();
    await expect(makeRun(['--name', 'rev', '--rounds', '1', '--seed', '301', '--repeat'], api)).rejects.toThrow(/has been reviewed.*gen:revise/s);
    expect(api.calls).toBe(calls);
    expect(readdirSync(path.join(bank, 'rounds', 'rev')).filter((f) => f.startsWith('review-'))).toEqual(['review-2.html']);
  }, 60_000);

  it('goes round again until everything that stands is approved', async () => {
    const records = readLedger();
    const page = new Set(cards('review-2.html').map((c) => c.id));
    const mend: QuestionEdit = { ...wordsOf(chosen.broken.question), stem: chosen.broken.question.stem.replace('What single word names', 'What plain word names') };
    const decisions = records.filter((r) => page.has(r.id)).map((r) => ({ id: r.id, rev: r.rev, hash: questionHash(r.question), decision: r.id === chosen.broken.id ? ('change' as const) : ('approved' as const), seconds: 9, note: '', ...(r.id === chosen.broken.id ? { edit: mend } : {}) }));
    const second = withDecisions(records, { review: 'rev-review-2', by: 'A reader', savedAt: '2026-12-24T10:00:00.000Z', decisions });
    expect(second.refused).toEqual([]);
    writeLedger(second.records);
    const report = (await revise(['--name', 'rev', '--budget', '30'], api))!;
    expect(report).toMatchObject({ revision: 3, changes: { asked: 1, passed: [chosen.broken.id] } });
    expect(cards('review-3.html').map((c) => c.id)).toEqual([chosen.broken.id]);
    // It takes the place of the page before it, whose questions have been decided or changed.
    expect(readdirSync(path.join(bank, 'rounds', 'rev')).filter((f) => f.startsWith('review-'))).toEqual(['review-3.html']);
    const last = by(readLedger()).get(chosen.broken.id)!;
    expect(last.earlier!.map((e) => e.rev)).toEqual([1, 2]);
    expect(last.ended).toBeUndefined();
    const all = withDecisions(readLedger(), { review: 'rev-review-3', by: 'A reader', savedAt: '2026-12-25T10:00:00.000Z', decisions: [{ id: last.id, rev: last.rev, hash: questionHash(last.question), decision: 'approved', seconds: 5, note: '' }] });
    expect(all.records.filter((r) => r.place && r.status !== 'rejected').flatMap(releaseBlockers)).toEqual([]);
    expect(loadNews()).toHaveLength(60);
    // The file of old decisions no longer fits the new words, and says so.
    expect(withDecisions(all.records, { review: 'rev', by: 'A reader', savedAt: '2026-12-23T10:00:00.000Z', decisions: [{ id: chosen.typed.id, rev: 1, hash: questionHash(chosen.typed.question), decision: 'approved', seconds: 1, note: '' }] }).refused).toEqual([{ id: chosen.typed.id, why: 'its words have changed since' }]);
  }, 120_000);
});
