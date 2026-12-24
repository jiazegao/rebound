import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadLabs } from '../labs';
import { loadSources } from '../sources';
import { lookAt, lookSystem, lookUser, readEvents, readLook, usable, type Case, type Told } from './look';

const dir = mkdtempSync(path.join(tmpdir(), 'rebound-look-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const c = (id: string): Case => ({ id, level: 'HS', year: 2014, question: { kind: 'tossup', subject: 'physics', format: 'short_answer', stem: 'What is the unit of power?', answer: 'JOULES', accept: [], reject: [] }, findings: ['A solver who saw only the question answered watt, with confidence 5 of 5.'] });
const page = (url: string) => ({ url, title: 'Watt', extract: 'The watt is the unit of power.' });
const ruled = (ruling: string, url: string) => `It is the watt.\n{"ruling": "${ruling}", "answer": "WATTS", "reason": "Power is measured in watts.", "evidence": [{"url": "${url}", "says": "the unit of power"}]}`;
const told = (more: Partial<Told>): Told => ({ text: '', queries: ['unit of power site:wikipedia.org'], pages: [], tools: ['web_search'], session: 's', ...more });
const options = { way: 'hermes' as const, lists: loadSources(), labs: loadLabs() };
const WIKI = 'https://en.wikipedia.org/wiki/Watt';

describe('the closer look', () => {
  it('shows the question with its answer line, its year and what was held against it', () => {
    expect(lookUser(c('a'))).toBe('<question published="2014">\nTOSS-UP · PHYSICS · Short Answer\nWhat is the unit of power?\nANSWER: JOULES\n</question>\n\n<held_against_the_answer_line>\n- A solver who saw only the question answered watt, with confidence 5 of 5.\n</held_against_the_answer_line>');
    expect(lookSystem('MS', 'hermes')).toContain('site:wikipedia.org');
    expect(lookSystem('MS', 'wiki')).toContain('look_up');
    expect(lookSystem('MS', 'closed')).not.toMatch(/web_search|site:|look_up/);
  });

  it('reads the ruling at the end, and drops a page that no search returned', () => {
    expect(readLook(ruled('key wrong', WIKI), new Set([WIKI]))).toEqual({ ruling: 'key wrong', answer: 'WATTS', reason: 'Power is measured in watts.', evidence: [{ url: WIKI, says: 'the unit of power' }] });
    expect(readLook(ruled('key wrong', 'https://en.wikipedia.org/wiki/Made_up'), new Set([WIKI]))!.evidence).toEqual([]);
    expect(readLook(ruled('probably wrong', WIKI))).toBeNull();
    expect(readLook('The key is wrong.')).toBeNull();
  });

  it("reads Hermes's record: the searches, what they returned, and how it ended", () => {
    const line = (o: unknown) => JSON.stringify(o);
    const out = [
      line({ type: 'system', subtype: 'init' }),
      line({ type: 'tool_use', name: 'web_search', input: { query: 'watt site:wikipedia.org' } }),
      line({ type: 'tool_result', name: 'web_search', output: JSON.stringify({ success: true, data: { web: [{ title: 'Watt', url: WIKI, description: 'The watt…', position: 1 }] } }, null, 2) }),
      line({ type: 'text', text: 'It' }),
      line({ type: 'result', session_id: 'local-1', exit_code: 0, text: ruled('key wrong', WIKI) }),
      'Session: local-1',
    ].join('\n');
    expect(readEvents(out)).toMatchObject({ queries: ['watt site:wikipedia.org'], pages: [{ url: WIKI, title: 'Watt', extract: 'The watt…' }], tools: ['web_search'], session: 'local-1' });
    expect(readEvents(out).error).toBeUndefined();
    expect(readEvents('').error).toMatch(/without a result/);
    expect(readEvents(line({ type: 'result', exit_code: 2, error: 'no model' })).error).toBe('no model');
  });

  it('does not use a ruling made after seeing another site, and asks once more', async () => {
    const prompts: string[] = [];
    const answers = [told({ text: ruled('key right', 'https://openstax.org/books/physics'), pages: [page('https://openstax.org/books/physics')] }), told({ text: ruled('key wrong', WIKI), pages: [page(WIKI)] })];
    const file = path.join(dir, 'one.jsonl');
    const out = await lookAt([c('a')], file, async (_system, p) => { prompts.push(p); return answers[prompts.length - 1]!; }, options);
    expect(prompts).toHaveLength(2);
    expect(prompts[1]).toContain('An earlier attempt left it out');
    expect(out.get('a')).toMatchObject({ tries: 2, outside: [], look: { ruling: 'key wrong' } });
    // What is on file is not asked again.
    await lookAt([c('a')], file, async () => { throw new Error('asked again'); }, options);
  });

  it('keeps a look that never came good as one that cannot be used', async () => {
    const out = await lookAt([c('b')], path.join(dir, 'two.jsonl'), async () => told({ text: ruled('key right', WIKI), pages: [page('https://quizlet.com/1')] }), options);
    expect(usable(out.get('b')!)).toBe(false);
    expect(out.get('b')!.outside).toEqual(['https://quizlet.com/1']);
  });

  it('stops when nothing answers', async () => {
    const cases = ['a', 'b', 'c', 'd', 'e', 'f'].map(c);
    await expect(lookAt(cases, path.join(dir, 'three.jsonl'), async () => told({ error: 'no model' }), { ...options, tries: 1 })).rejects.toThrow(/5 failures in a row.*no model/);
  });
});
