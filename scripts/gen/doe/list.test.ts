import { describe, expect, it } from 'vitest';
import type { DoeKeyCorrection } from '../../../src/core/importers/doeKeys';
import type { Question } from '../../../src/core/schema';
import type { LibraryQuestion } from '../library';
import type { KeptRuling, Plan } from './agents';
import { page, rulingsOf, type Results } from './list';
import type { Ruling } from './look';

const question = (id: string, more: Partial<Question> = {}): Question => ({ id, number: 1, kind: 'tossup', subject: 'earth_space', sourceCategory: 'EARTH', format: 'short_answer', stem: `What is ${id}?`, answer: 'IRON', accept: [], reject: [], source: { provider: 'doe', setId: 's', roundId: 'r', credit: '' }, ...more }) as Question;
const ruling = (id: string, r: Ruling, more: Partial<KeptRuling> = {}): KeptRuling => ({ id, ruling: r, right: 'GOLD', confidence: 4, reason: `Reason for ${id}.`, batch: '01', control: false, key: 'IRON', rival: 'gold', blind: null, ...more });
const fix = (id: string, more: Partial<DoeKeyCorrection>): DoeKeyCorrection => ({ id, printed: 'IRON', why: `Why ${id} is off.`, checked: '2026-12-24', ...more });
const plan = (more: Partial<Plan> = {}): Plan => ({ made: '', real: [], twins: {}, controls: [], ...more });

const qs = [
  question('wrong'),
  question('letter', { format: 'multiple_choice', choices: { W: 'Dry', X: 'IgG [eye-jee-JEE] <sup>', Y: 'Wet', Z: 'Cold' }, answerLetter: 'W', answer: 'DRY' }),
  question('unsure'),
  question('argued'),
  question('misprint', { flags: ['erratum'] }),
  question('live'),
  question('again'),
  question('read'),
  question('alone'),
  question('past'),
];
const results: Results = {
  library: new Map<string, LibraryQuestion>(qs.map((q) => [q.id, { question: q, level: q.id === 'argued' ? 'MS' : 'HS', setId: 's', roundId: 'r', round: 1, year: 2014 }])),
  ruled: rulingsOf([
    { name: 'first', plan: plan({ twins: { again: 'live' } }), rulings: [ruling('live', 'key wrong')] },
    { name: 'second', plan: plan(), rulings: [ruling('wrong', 'key wrong', { sources: [{ url: 'https://en.wikipedia.org/wiki/Gold_(metal)', says: 'so <b>' }] }), ruling('letter', 'key wrong', { key: 'W) DRY (ACCEPT: DRY AIR)' }), ruling('unsure', 'key wrong'), ruling('argued', 'ambiguous'), ruling('misprint', 'key wrong')] },
  ]),
  corrections: [fix('live', { answer: 'GOLD' }), fix('again', {}), fix('past', { outdated: true, why: 'It is gold since 2016.' })],
  proposed: [fix('wrong', { answer: 'IgG', accept: ['GOLD'] }), fix('letter', { answerLetter: 'X' })],
  readings: new Map([['read', { id: 'read', ruling: 'out of date', why: 'It is gold now.' }]]),
  rest: [{ id: 'read', key: 'IRON', said: '', looks: [] }, { id: 'alone', key: 'IRON', said: 'gold', looks: [{ ruling: 'cannot tell', answer: '', reason: 'No source.', evidence: [] }] }],
};
const html = page(results);
const under = (title: string) => {
  const at = html.indexOf(`<summary>${title}`);
  return at < 0 ? '' : html.slice(at, html.indexOf('</details>\n', at) < 0 ? undefined : html.indexOf('</details>\n', at));
};
const ids = (part: string) => [...part.matchAll(/<article id="([^"]+)"/g)].map((m) => m[1]);

describe('the page of doubted keys', () => {
  it('puts what waits for a decision first, with how it would read', () => {
    expect(ids(under('Opus calls the key wrong')).sort()).toEqual(['letter', 'unsure', 'wrong']);
    expect(html).toContain('<summary>Opus calls the key wrong (3 high school, 0 middle school)</summary>');
    expect(html).toContain('<td>W) DRY</td><td>X) IGG &lt;SUP&gt;</td>');
    expect(html).toContain('<td>IRON</td><td>IgG</td>');
    expect(html).toContain('<td>IRON</td><td>no correction written</td>');
    expect(html).toContain('<b>It would read:</b> IgG (also accepted: GOLD)<br>Why wrong is off.');
    expect(ids(under('Right when it was printed'))).toEqual(['read']);
  });

  it('keeps apart what is on the site, what is arguable and what nobody else has looked at', () => {
    expect(ids(under('Corrected'))).toEqual(['live']);
    // The same question in another round has the first one's ruling and picture.
    expect(under('Marked as doubtful')).toContain('the same question as live');
    expect(under('Marked as doubtful')).toContain('src="first/pictures/live.png"');
    expect(ids(under('Arguable: another answer'))).toEqual(['argued']);
    expect(under('Only the local model has looked')).toContain('No source.');
    // Noted on without an agent's ruling.
    expect(ids(under('Marked as out of date'))).toEqual(['past']);
    expect(under('Marked as out of date')).toContain('<b>On the site:</b> DOE’s answer stays, marked as out of date<br>It is gold since 2016.');
    // A letter known to be misprinted is corrected elsewhere (doeErrata.ts).
    expect(html).not.toContain('id="misprint"');
  });

  it('takes no markup from a question, a source or a model', () => {
    expect(html).not.toMatch(/<sup>|so <b>/);
    expect(html).toContain('<a href="https://en.wikipedia.org/wiki/Gold_(metal)">en.wikipedia.org: Gold (metal)</a>: so &lt;b&gt;');
  });
});
