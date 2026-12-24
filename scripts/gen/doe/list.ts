/**
 * Stage E: everything the check found, as one page for a person to decide on (keys-to-check.html, beside the replies).
 *
 *   npx tsx scripts/gen/doe/list.ts
 *
 * It puts together what the model on this computer doubts (findings-*.json, from check.ts), what the agents made of it
 * (<folder>/rulings.json, from agents.ts), and what Rebound corrects already (src/core/importers/doeKeys.ts). What waits for
 * a decision comes first. Two files in the same folder are optional, and written by whoever goes through the results:
 *
 *  - `proposed.json`: corrections to put to the maintainer, as they would stand in doeKeys.ts. The page shows how each
 *    would read on the site. Once approved, they are copied there.
 *  - `readings.json`: a ruling and a sentence on keys that no agent was asked about, by somebody who had the key in view.
 *    It can hold keys that are on none of the lists.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOE_KEY_CORRECTIONS, type DoeKeyCorrection } from '../../../src/core/importers/doeKeys';
import type { Level } from '../../../src/core/schema';
import { loadLibrary, type LibraryQuestion } from '../library';
import { LEVEL_NAME } from '../steps/show';
import { withoutGuides } from '../text';
import { trial } from '../trials/common';
import { passes, printedKey, type KeptRuling } from './agents';
import { findingsFile, readFindings, type Found } from './check';
import type { Ruling } from './look';
import { CHECK_DIR } from './pass';

/** A ruling by somebody who saw the key from the start: weaker than an agent's. */
export interface Reading {
  id: string;
  ruling: Ruling;
  why: string;
}

/** An agent's ruling with the folder its picture is in. A question printed twice has the ruling its twin got. */
export interface Ruled extends KeptRuling {
  folder: string;
  twinOf?: string;
}

export interface Results {
  library: ReadonlyMap<string, LibraryQuestion>;
  ruled: ReadonlyMap<string, Ruled>;
  corrections: readonly DoeKeyCorrection[];
  proposed: readonly DoeKeyCorrection[];
  readings: ReadonlyMap<string, Reading>;
  /** Doubted keys that no agent has ruled on. */
  rest: ReadonlyArray<Pick<Found, 'id' | 'key' | 'said' | 'looks'>>;
}

/** Every ruling the agents gave, by question: the last one counts. */
export function rulingsOf(all: ReturnType<typeof passes>): Map<string, Ruled> {
  const out = new Map<string, Ruled>();
  for (const { name, rulings } of all) for (const r of rulings) out.set(r.id, { ...r, folder: name });
  for (const { plan } of all) for (const [id, twinOf] of Object.entries(plan.twins)) if (out.has(twinOf)) out.set(id, { ...out.get(twinOf)!, id, twinOf });
  return out;
}

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** "en.wikipedia.org: Coastal aquifer" for a page's address. */
function nameOf(address: string): string {
  try {
    const u = new URL(address);
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '').replace(/_/g, ' ');
    return `${u.hostname.replace(/^www\./, '')}${last ? `: ${last}` : ''}`;
  } catch {
    return address;
  }
}

const CSS = 'body{font:16px/1.5 system-ui;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1c1c1c;background:#fff}article{border-top:1px solid #ccc;padding:.6rem 0}h3{margin:.2rem 0;font-size:1rem}small{font-weight:400;color:#555}.src{font-size:.92rem;color:#444}.new{border-left:4px solid #2f6f4f;padding-left:.7rem}summary{font-size:1.2rem;font-weight:600;cursor:pointer;margin:1rem 0}.more>summary{font-size:.95rem;font-weight:400;margin:.3rem 0}img{max-width:100%;background:#fff}table{border-collapse:collapse;width:100%;font-size:.92rem}th,td{text-align:left;vertical-align:top;padding:.3rem .5rem .3rem 0;border-top:1px solid #ddd;overflow-wrap:anywhere}td:first-child{white-space:nowrap}@media(prefers-color-scheme:dark){body{background:#161616;color:#eee}small,.src{color:#aaa}a{color:#8ab4f8}article,th,td{border-color:#444}}';

/** The whole page. Nothing in it is an instruction: every word from a model or a question is escaped. */
export function page({ library, ruled, corrections, proposed, readings, rest }: Results): string {
  const corrected = new Map(corrections.map((c) => [c.id, c]));
  const planned = new Map(proposed.map((c) => [c.id, c]));
  const levelOf = (id: string): Level => library.get(id)!.level;
  const head = (id: string, note = '') => {
    const x = library.get(id)!;
    return `<h3>${id} <small>${x.year ?? 'no year'} · ${LEVEL_NAME[x.level]} · ${esc(x.question.subject.replace(/_/g, ' '))}${note}</small></h3><p>${esc(x.question.stem)}</p>${x.question.choices ? `<p>${Object.entries(x.question.choices).map(([l, c]) => `${l}) ${esc(c)}`).join('<br>')}</p>` : ''}`;
  };
  const isReplaced = (c: DoeKeyCorrection) => !!(c.answer || c.answerLetter);
  const newAnswer = (c: DoeKeyCorrection) => (c.answerLetter ? `${c.answerLetter}) ${withoutGuides(library.get(c.id)!.question.choices?.[c.answerLetter] ?? '').toUpperCase()}` : (c.answer ?? `DOE’s answer stays, marked as ${c.outdated ? 'out of date' : 'doubtful'}`));
  const onSite = (c: DoeKeyCorrection, lead: string) => `<p class="new"><b>${lead}</b> ${esc(newAnswer(c))}${c.accept?.length ? ` (also accepted: ${esc(c.accept.join(' / '))})` : ''}${c.reject?.length ? ` (not accepted: ${esc(c.reject.join(' / '))})` : ''}<br>${esc(c.why)}</p>`;
  const byAgent = (r: Ruled) => {
    const sources = (r.sources ?? []).map((s) => `<li><a href="${esc(s.url)}">${esc(nameOf(s.url))}</a>: ${esc(s.says)}</li>`).join('');
    const now = corrected.get(r.id);
    const plan = now ? undefined : planned.get(r.id);
    return `<article id="${r.id}">${head(r.id, ` · how sure: ${r.confidence} of 5${r.twinOf ? ` · the same question as ${r.twinOf}` : ''}`)}<p><b>DOE’s key:</b> ${esc(r.key)}<br><b>Opus:</b> ${esc(r.right)}</p><p>${esc(r.reason)}</p>${r.forDoe ? `<p class="src"><b>The best case for DOE:</b> ${esc(r.forDoe)}</p>` : ''}${plan ? onSite(plan, 'It would read:') : ''}${now ? onSite(now, 'On the site:') : ''}<details class="more"><summary>${sources ? 'Sources, and DOE’s printed page' : 'DOE’s printed page'}</summary>${sources ? `<ul class="src">${sources}</ul>` : ''}<img loading="lazy" alt="The question as DOE printed it" src="${esc(r.folder)}/pictures/${r.twinOf ?? r.id}.png"></details></article>`;
  };
  const byReading = (f: Results['rest'][number]) => {
    const why = readings.get(f.id)?.why ?? f.looks[0]?.reason;
    return `<article id="${f.id}">${head(f.id)}<p><b>DOE’s key:</b> ${esc(f.key)}${f.said ? `<br><b>The local model:</b> ${esc(f.said)}` : ''}</p>${why ? `<p>${esc(why)}</p>` : ''}${planned.get(f.id) ? onSite(planned.get(f.id)!, 'It would read:') : ''}</article>`;
  };
  const inOrder = (a: Ruled, b: Ruled) => b.confidence - a.confidence || levelOf(a.id).localeCompare(levelOf(b.id)) || (library.get(b.id)!.year ?? 0) - (library.get(a.id)!.year ?? 0) || a.id.localeCompare(b.id);
  const all = [...ruled.values()].filter((r) => library.has(r.id)).sort(inOrder);
  const known = new Set(all.filter((r) => library.get(r.id)!.question.flags?.includes('erratum')).map((r) => r.id));
  const waiting = all.filter((r) => !corrected.has(r.id) && !known.has(r.id));
  const of = (ruling: Ruling) => waiting.filter((r) => r.ruling === ruling);
  const readAs = (ruling: Ruling | null) => rest.filter((f) => (readings.get(f.id)?.ruling ?? null) === ruling);
  const n = (ids: ReadonlyArray<{ id: string }>) => `${ids.filter((x) => levelOf(x.id) === 'HS').length} high school, ${ids.filter((x) => levelOf(x.id) === 'MS').length} middle school`;
  const section = (title: string, items: ReadonlyArray<{ id: string }>, body: string, { about = '', open = false } = {}) => (items.length ? `<details${open ? ' open' : ''}><summary>${title} (${n(items)})</summary>${about ? `<p>${about}</p>` : ''}${body}</details>` : '');
  const cards = (rs: readonly Ruled[]) => rs.map(byAgent).join('');
  const read = (fs: Results['rest']) => fs.map(byReading).join('');
  // What is on the site: the agents' rulings first, and then what was noted on without one.
  const settled = [...all.flatMap((r) => corrected.get(r.id) ?? []), ...corrections.filter((c) => !ruled.has(c.id) && library.has(c.id))];
  const onlySite = (c: DoeKeyCorrection) => `<article id="${c.id}">${head(c.id)}<p><b>DOE’s key:</b> ${esc(c.printed)}</p>${onSite(c, 'On the site:')}</article>`;
  const siteCards = (cs: readonly DoeKeyCorrection[]) => cs.map((c) => (ruled.has(c.id) ? byAgent(ruled.get(c.id)!) : onlySite(c))).join('');
  const replaced = settled.filter(isReplaced);
  const outdated = settled.filter((c) => c.outdated);
  const doubtful = settled.filter((c) => !isReplaced(c) && !c.outdated);
  const wrong = of('key wrong');
  const old = [...of('out of date'), ...readAs('out of date')];
  const table = `<table><tr><th>Question</th><th>DOE’s key</th><th>It would read</th></tr>${[...wrong].sort((a, b) => a.id.localeCompare(b.id)).map((r) => `<tr><td><a href="#${r.id}">${r.id.replace('doe-', '')}</a></td><td>${esc(r.key.replace(/\s*\((?:ACCEPT|DO NOT ACCEPT|Solution)[\s\S]*$/, ''))}</td><td>${planned.has(r.id) ? (isReplaced(planned.get(r.id)!) ? esc(newAnswer(planned.get(r.id)!)) : 'doubtful') : 'no correction written'}</td></tr>`).join('')}</table>`;
  return [
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>DOE keys to check</title><style>${CSS}</style><h1>DOE keys to check</h1>`,
    '<p>A model on this computer answered every question DOE has published, and disputed some of the keys. Claude Opus 5.6 then checked the strongest doubts: it answered each question before it saw DOE’s answer, and looked at the page as DOE printed it. Both can be wrong, so a person who knows the subject has the last word. What is said of a source comes from a search summary: open the page before quoting it.</p>',
    '<h2>For you to decide</h2>',
    wrong.length ? table : '<p>Nothing waits.</p>',
    section('Opus calls the key wrong', wrong, cards(wrong), { about: 'Not on the site yet. The surest come first. The green line shows how the question would read.', open: true }),
    section('Right when it was printed, out of date now', old, cards(of('out of date')) + read(readAs('out of date')), { about: 'Not on the site yet.', open: true }),
    '<h2>No change proposed</h2>',
    section('Arguable: another answer is at least as good', of('ambiguous'), cards(of('ambiguous'))),
    section('Opus could not settle it', of('cannot tell'), cards(of('cannot tell'))),
    section('Opus upholds DOE’s key', of('key right'), cards(of('key right'))),
    '<h2>The local model’s weaker doubts</h2>',
    section('Arguable, on a reading with the key in view', readAs('ambiguous'), read(readAs('ambiguous'))),
    section('DOE’s key holds, on a reading with the key in view', readAs('key right'), read(readAs('key right'))),
    section('Could not be settled', readAs('cannot tell'), read(readAs('cannot tell'))),
    section('Only the local model has looked', readAs(null), read(readAs(null))),
    '<h2>On the site already</h2>',
    section('Corrected', replaced, siteCards(replaced)),
    section('Marked as doubtful, with DOE’s answer kept', doubtful, siteCards(doubtful)),
    section('Marked as out of date, with DOE’s answer kept', outdated, siteCards(outdated)),
    '</html>',
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  trial(async () => {
    const optional = <T>(name: string): T[] => (existsSync(path.join(CHECK_DIR, name)) ? (JSON.parse(readFileSync(path.join(CHECK_DIR, name), 'utf8')) as T[]) : []);
    const library = new Map(loadLibrary().map((x) => [x.question.id, x]));
    const ruled = rulingsOf(passes());
    const corrected = new Set(DOE_KEY_CORRECTIONS.map((c) => c.id));
    const rest = (['HS', 'MS'] as const).flatMap((l) => (existsSync(findingsFile(CHECK_DIR, l)) ? readFindings(CHECK_DIR, l).found : [])).filter((f) => !ruled.has(f.id) && !corrected.has(f.id) && library.has(f.id));
    const proposed = optional<DoeKeyCorrection>('proposed.json');
    const readings = new Map(optional<Reading>('readings.json').map((r) => [r.id, r]));
    const listed = new Set(rest.map((f) => f.id));
    const more = [...readings.keys()].filter((id) => !listed.has(id) && !ruled.has(id) && !corrected.has(id) && library.has(id)).map((id) => ({ id, key: printedKey(library.get(id)!.question), said: '', looks: [] }));
    // A proposal is written for DOE's own words, and those must still be the words in the library.
    for (const c of proposed) if (!library.has(c.id) || printedKey(library.get(c.id)!.question) !== c.printed) throw new Error(`proposed.json: ${c.id} is not printed "${c.printed}".`);
    const file = path.join(CHECK_DIR, 'keys-to-check.html');
    writeFileSync(file, page({ library, ruled, corrections: DOE_KEY_CORRECTIONS, proposed, readings, rest: [...rest, ...more] }));
    const open = [...ruled.values()].filter((r) => !corrected.has(r.id) && !library.get(r.id)?.question.flags?.includes('erratum'));
    console.log(`${open.filter((r) => r.ruling === 'key wrong').length} keys called wrong and ${open.filter((r) => r.ruling === 'out of date').length + [...rest, ...more].filter((f) => readings.get(f.id)?.ruling === 'out of date').length} out of date wait for a decision, ${proposed.filter((c) => !corrected.has(c.id)).length} of them with a correction written. ${rest.filter((f) => !readings.has(f.id)).length} doubts only the local model has looked at. ${file}`);
  });
}
