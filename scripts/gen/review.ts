/**
 * Sign-off by a person (plan step 10): the page a round is reviewed on, and reading the decisions back.
 *
 *   npx tsx scripts/gen/review.ts --write hs-late-1                    (write a finished run's packets and page again)
 *   npx tsx scripts/gen/review.ts --read decisions-hs-late-1.json      (npm run gen:review -- --read …)
 *   npx tsx scripts/gen/review.ts --list hs-late-1 [--all]             (print the questions nobody has decided on, or all)
 *   npx tsx scripts/gen/review.ts --notes notes.json --by "Claude"     (note what to change or replace, before the review)
 *
 * --list and --notes are for whoever reads a round before the person does. The notes are a list, and are taken together
 * or not at all. What a person has approved is not touched this way, unless --by names that person: it is how a decision
 * they give in a chat, and not on the page, gets into the ledger.
 *
 *   [{ "id": "rb-hs-000123", "do": "reject", "why": "The same sum as a week ago." },                    (another question takes its place)
 *    { "id": "rb-hs-000124", "do": "change", "why": "Make it multiple choice: few know the name." },    (the writer makes the change)
 *    { "id": "rb-hs-000125", "do": "change", "why": "Two choices are one idea.", "words": { "choices": { "Z": "Saturn" } } }]
 *
 * "words" are any of format, stem, answer, accept, reject, choices and answerLetter. What is left out stays as it is. A
 * note can be taken back before revise.ts has acted on it: { "id": "…", "do": "keep", "why": "Not worth its price." }.
 *
 * The page is one file that works without a network. It shows a question at a time as it will be read, keeps the answer
 * back until it is asked for, and then shows why the answer is right, the pages it rests on, what every check found and
 * the closest DOE questions. It times each question, because nobody has measured how long a review takes, and that is
 * what limits how many rounds can be made. Decisions are kept in the browser as they are made, and saved to a file.
 *
 * Reading them back writes each decision into the ledger. A question is approved only in the words it was approved in:
 * the page carries each one's fingerprint (hash.ts), and a decision on other words is refused.
 *
 * A question that needs a change can be reworded on the page itself, or the change asked for in a note. Either way it is
 * not approved yet: revise.ts puts the change in, has the new words checked, fills the places of rejected questions, and
 * writes a second page with only what is new.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS, SUBJECT_LABELS, type Question } from '../../src/core/schema';
import { answerLine } from '../../src/core/studio';
import type { CheckContext, Finding } from './checks';
import { checkQuestion, tidy } from './checks';
import { questionHash } from './hash';
import { loadLabs } from './labs';
import { BANK_DIR, LEDGER_FILE, NOT_APPROVED, readLedger, releaseBlockers, writeLedger } from './ledger';
import { loadProfile } from './profile';
import type { Judgment } from './steps/judge';
import type { SecondLook } from './steps/second';
import type { SourceCheck } from './steps/source';
import { isIdentifyAll, isRank, median } from './text';
import type { BankRecord, CheckResult, Draft, Form, QuestionEdit, QuestionText } from './types';

/* ------------------------------------------------------------------ */
/* What the page shows                                                 */
/* ------------------------------------------------------------------ */

interface Line {
  /** Who or what found it. */
  what: string;
  /** 'ok', 'doubt' (a check that raised one, whatever became of it) or 'note'. */
  mark: 'ok' | 'doubt' | 'note';
  text: string;
}

export interface Card {
  id: string;
  rev: number;
  hash: string;
  /** "Round 1 · Toss-up 7" */
  place: string;
  short: string;
  about: string;
  stem: string;
  choices: string[];
  answer: string;
  /** The question as it is typed: what the page's own editor starts from. */
  words: QuestionEdit;
  /** What stands in the way of its release besides a person's word. Such a question cannot be approved. */
  blocked: string[];
  why: string[];
  sources: Array<{ title: string; url: string; quote: string }>;
  checks: Line[];
  before: { stem: string; answer: string; reason: string } | null;
  /** The words it had before someone asked for a change, who that was, and what they asked for. */
  changed: { stem: string; answer: string; note: string; by: string } | null;
  closest: Array<{ id: string; question: string; compare: string }>;
}

type Lookup = (id: string) => Pick<Question, 'stem' | 'answer' | 'format' | 'answerLetter' | 'accept' | 'reject'> | undefined;

const details = <T,>(check: CheckResult | undefined): T | undefined => check?.details as T | undefined;

/** What each check found, in plain sentences. With `rules` the house-style checks are run again, as they stand today. */
function checkLines(r: BankRecord, rules?: CheckContext): Line[] {
  const out: Line[] = [];
  const add = (what: string, ok: boolean, text: string) => out.push({ what, mark: ok ? 'ok' : 'doubt', text });
  type Solved = { answer?: string; letter?: string; verdict?: string; confidence?: number; seconds?: number; others?: string[]; problems?: Array<{ kind: string; note: string }>; remarks?: string[]; unanswered?: string };
  for (const [name, what] of [['solve', 'First solver'], ['solve-2', 'Second solver']] as const) {
    const check = r.checks[name];
    const d = details<Solved>(check);
    if (!check || !d) continue;
    if (d.unanswered) add(what, false, `Gave no answer (${d.unanswered}).`);
    else {
      const said = `${d.letter ? `${d.letter}) ` : ''}${d.answer}`;
      const doubts = [...(d.others ?? []).map((o) => `Thought "${o}" could also be defended.`), ...(d.problems ?? []).map((p) => `Reported a fault (${p.kind}): ${p.note}`)];
      add(what, check.passed, `${d.verdict === 'agrees' ? 'Agrees' : d.verdict === 'close' ? 'Is close' : 'Disagrees'}: answered ${said}, sure ${d.confidence} of 5, about ${Math.round(d.seconds ?? 0)} seconds. ${doubts.join(' ')}`.trim());
      for (const remark of d.remarks ?? []) out.push({ what, mark: 'note', text: remark });
    }
  }
  const compute = r.checks.compute;
  const c = details<{ answer?: string; letter?: string; problems?: string[]; unread?: string }>(compute);
  if (compute && c) add('Worked out in code', compute.passed, c.unread ? `No result (${c.unread}).` : `Gave ${c.letter ? `${c.letter}) ` : ''}${c.answer}. ${(c.problems ?? []).join(' ')}`.trim());
  const source = r.checks.source;
  const s = details<Partial<SourceCheck> & { unread?: string }>(source);
  if (source && s) add('Search for a source', source.passed, s.unread ? `No result (${s.unread}).` : `${s.verdict === 'supported' ? 'Supported' : s.verdict === 'contradicted' ? 'Contradicted' : 'Not found'}: ${s.claim}${s.opening ? ` The opening sentence is ${s.opening === 'unsure' ? 'not certain' : s.opening}.` : ''}`);
  const second = r.checks['second-look'];
  const l = details<Partial<SecondLook> & { unread?: string; spotCheck?: boolean }>(second);
  if (second && l) add(l.spotCheck ? 'Second look (spot check)' : 'Second look', second.passed, l.unread ? `No ruling (${l.unread}).` : `Ruled "${l.ruling}": ${l.reason}`);
  const found = rules ? checkQuestion({ question: r.question, level: r.level, ...(r.slot ? { form: r.slot.form } : {}), sources: r.sources, ...(r.asOf ? { asOf: r.asOf } : {}) }, rules) : (details<Finding[]>(r.checks.style) ?? []);
  for (const f of found) out.push({ what: 'House style', mark: f.level === 'error' ? 'doubt' : 'note', text: f.message });
  if (r.ended && r.status !== 'rejected') out.push({ what: 'The change that was asked for', mark: 'doubt', text: `It did not pass (${r.ended.step}): ${r.ended.reason}` });
  for (const remark of r.remarks ?? []) out.push({ what: 'Remark', mark: 'note', text: remark });
  if (r.reasons?.problem) out.push({ what: 'The writer', mark: 'note', text: r.reasons.problem });
  return out;
}

/** The parts of a question a person can change. */
export function wordsOf(q: QuestionText): QuestionEdit {
  return { format: q.format, stem: q.stem, answer: q.answer, accept: q.accept, reject: q.reject, ...(q.format === 'multiple_choice' && q.choices ? { choices: q.choices, ...(q.answerLetter ? { answerLetter: q.answerLetter } : {}) } : {}) };
}

export function card(r: BankRecord, group: string, lookup: Lookup, rules?: CheckContext): Card {
  const q = r.question;
  const last = r.earlier?.at(-1);
  const kind = q.kind === 'tossup' ? 'Toss-up' : 'Bonus';
  const slot = r.place?.slot;
  const rating = details<{ score?: number }>(r.checks.difficulty)?.score;
  const form = { multiple_choice: 'multiple choice', short_answer: 'short answer', identify_all: '"Identify all"', rank: '"Rank"' }[r.slot?.form ?? q.format];
  const judgment = details<Judgment>(r.checks.original);
  return {
    id: r.id,
    rev: r.rev,
    hash: questionHash(q),
    place: slot ? `${group} · ${kind} ${Number(slot.slice(1))}` : `${group} · ${kind}`,
    short: slot ? `${slot[0] === 't' ? 'T' : 'B'}${Number(slot.slice(1))}` : r.id.replace(/^rb-hs-0*/, '#'),
    about: [SUBJECT_LABELS[q.subject], form, r.slot?.skill, rating ? `difficulty ${rating} of 5` : ''].filter(Boolean).join(' · '),
    stem: q.stem,
    choices: q.format === 'multiple_choice' && q.choices ? LETTERS.map((l) => `${l}) ${q.choices![l]}`) : [],
    answer: answerLine(q),
    words: wordsOf(q),
    blocked: releaseBlockers(r).filter((b) => b !== NOT_APPROVED),
    why: [r.reasons?.why ?? '', ...(r.reasons?.whyNot ?? []), r.reasons?.working ? `Working: ${r.reasons.working}` : ''].filter(Boolean),
    sources: r.sources.map((s) => ({ title: s.published ? `${s.title} (${s.published})` : s.title, url: s.url, quote: s.quote ?? '' })),
    checks: checkLines(r, rules),
    before: r.before ? { stem: r.before.question.stem, answer: answerLine(r.before.question), reason: r.before.reason } : null,
    changed: last ? { stem: last.question.stem, answer: answerLine(last.question), note: last.review?.note ?? '', by: last.review?.by ?? 'a reviewer' } : null,
    closest: (judgment?.closest ?? []).flatMap((c) => {
      const found = c.id ? lookup(c.id) : undefined;
      return found ? [{ id: c.id, question: `${found.stem} — ${answerLine(found)}`, compare: c.compare }] : [];
    }),
  };
}

/** A card in plain text, for a terminal: what the page shows, less what the checks found in order. */
export function listText(c: Card): string {
  const line = (mark: string, text: string) => `  ${mark} ${text}`;
  return [
    `${c.place} · ${c.id} · ${c.about}`,
    `  ${c.stem}`,
    ...c.choices.map((x) => `    ${x}`),
    `  ANSWER: ${c.answer}`,
    ...(c.why.length ? [`  Why: ${c.why.join(' ')}`] : []),
    ...c.checks.filter((k) => k.mark !== 'ok').map((k) => line(k.mark === 'doubt' ? '!' : '-', `${k.what}: ${k.text}`)),
    ...c.checks.filter((k) => k.mark === 'ok' && k.what.startsWith('Second look')).map((k) => line('=', `${k.what}: ${k.text}`)),
    ...(c.before ? [line('~', `Mended by the checks. Before: ${c.before.stem} (${c.before.reason})`)] : []),
    ...(c.changed ? [line('~', `Changed, as ${c.changed.by} asked. Before: ${c.changed.stem}${c.changed.note ? ` (${c.changed.note})` : ''}`)] : []),
    ...(c.blocked.length ? [line('X', `Cannot be approved: ${c.blocked.join(' ')}`)] : []),
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* The page                                                            */
/* ------------------------------------------------------------------ */

const STYLE = `
:root { color-scheme: light dark; --bg: #f6f7f9; --card: #fff; --ink: #1b1f24; --soft: #5b6572; --line: #d9dee5; --accent: #1f5fbf; --ok: #1d7a46; --doubt: #a35200; --bad: #b3261e; --field: #fff; }
@media (prefers-color-scheme: dark) { :root { --bg: #14171b; --card: #1d2126; --ink: #e8ebef; --soft: #a3adb9; --line: #343a42; --accent: #8ab4f8; --ok: #6fcf97; --doubt: #f0b35e; --bad: #f28b82; --field: #14171b; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 system-ui, "Segoe UI", sans-serif; }
header { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; padding: 10px 20px; background: var(--card); border-bottom: 1px solid var(--line); }
header h1 { margin: 0; font-size: 17px; }
header .grow { flex: 1; }
header label { color: var(--soft); font-size: 14px; }
input, textarea { font: inherit; color: inherit; background: var(--field); border: 1px solid var(--line); border-radius: 6px; padding: 6px 8px; }
main { display: grid; grid-template-columns: 230px minmax(0, 760px); gap: 24px; justify-content: center; padding: 20px; }
nav h2 { margin: 14px 0 6px; font-size: 14px; color: var(--soft); font-weight: 600; }
nav h2:first-child { margin-top: 0; }
nav .chips { display: flex; flex-wrap: wrap; gap: 4px; }
button { font: inherit; color: inherit; background: var(--card); border: 1px solid var(--line); border-radius: 6px; padding: 7px 14px; cursor: pointer; }
button:hover { border-color: var(--accent); }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
nav button { min-width: 46px; padding: 3px 6px; font-size: 13px; }
nav button[aria-current] { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.approved { color: var(--ok); } .change { color: var(--doubt); } .rejected { color: var(--bad); } .unsure { color: var(--soft); }
nav button.approved::before { content: "✓ "; } nav button.change::before { content: "✎ "; } nav button.rejected::before { content: "✕ "; } nav button.unsure::before { content: "? "; }
article { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 22px 26px; }
.meta { color: var(--soft); font-size: 14px; }
.stem { margin: 12px 0; font-size: 20px; line-height: 1.5; }
.choices { margin: 0; padding: 0; list-style: none; font-size: 18px; }
.answer { font-size: 19px; font-weight: 650; margin: 4px 0 10px; }
h3 { margin: 22px 0 6px; font-size: 15px; }
.rows { margin: 0; padding: 0; list-style: none; }
.rows li { padding: 6px 0; border-top: 1px solid var(--line); }
.rows li:first-child { border-top: 0; }
.rows b { font-weight: 600; }
.ok b::before { content: "✓ "; color: var(--ok); } .doubt b::before { content: "! "; color: var(--doubt); }
.note { color: var(--soft); }
q { font-style: italic; }
a { color: var(--accent); overflow-wrap: anywhere; }
.decide { position: sticky; bottom: 0; margin-top: 16px; padding: 14px 26px; background: var(--card); border: 1px solid var(--line); border-radius: 10px; }
.decide .buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.decide textarea { width: 100%; min-height: 44px; }
.decide button[aria-pressed="true"] { box-shadow: 0 0 0 2px currentColor; }
.decide:has(#edit:not([hidden])) { position: static; }
#edit { margin: 10px 0 0; padding: 10px 14px 14px; border: 1px solid var(--line); border-radius: 8px; }
#edit[hidden] { display: none; }
#edit legend { font-weight: 600; }
#edit label { display: block; margin-top: 8px; font-size: 14px; color: var(--soft); }
#edit input[type="text"] { width: 100%; }
#edit .row { display: flex; gap: 16px; align-items: center; }
#edit .row label { white-space: nowrap; }
#e-choice-part .row label { min-width: 42px; }
#edit .row input[type="text"] { margin-top: 8px; }
.primary { background: var(--accent); color: var(--card); border-color: var(--accent); }
.message { min-height: 1.5em; color: var(--bad); font-size: 14px; }
kbd { font: 12px ui-monospace, monospace; border: 1px solid var(--line); border-radius: 4px; padding: 0 4px; }
@media (max-width: 860px) { main { grid-template-columns: minmax(0, 1fr); padding: 12px; } .decide { position: static; } }
`;

/** The page's own script. It puts every text into the page as text, never as markup. */
const SCRIPT = `
(function () {
  'use strict';
  var data = JSON.parse(document.getElementById('data').textContent);
  var cards = [];
  data.groups.forEach(function (g) { g.cards.forEach(function (c) { cards.push(c); }); });
  var store = 'rebound-review-' + data.name;
  var state = { by: '', showAnswers: false, decisions: {} };
  try { var kept = JSON.parse(localStorage.getItem(store) || 'null'); if (kept && kept.decisions) state = kept; } catch (e) { /* a browser that keeps nothing still works until it is closed */ }
  var at = 0, shown = false, active = Date.now();
  var $ = function (id) { return document.getElementById(id); };
  function keep() { try { localStorage.setItem(store, JSON.stringify(state)); } catch (e) { /* as above */ } }
  function el(tag, props, children) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { if (k === 'text') n.textContent = props[k]; else if (k === 'on') n.addEventListener('click', props[k]); else n.setAttribute(k, props[k]); });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function mine(c) { var d = state.decisions[c.id]; if (!d || d.hash !== c.hash) d = state.decisions[c.id] = { hash: c.hash, rev: c.rev, decision: '', note: '', seconds: 0 }; return d; }
  var LETTERS = ['W', 'X', 'Y', 'Z'];
  /* The editor: what is typed is kept as the question's new words while it differs from the old ones. */
  function squeeze(text) { return text.replace(/\\s+/g, ' ').trim(); }
  function lines(text) { return text.split('\\n').map(squeeze).filter(Boolean); }
  function keyOf(w) { return JSON.stringify(w.format === 'multiple_choice' ? [w.stem, LETTERS.map(function (l) { return (w.choices || {})[l] || ''; }), w.answerLetter || ''] : [w.stem, w.answer, w.accept, w.reject]); }
  function showKind(multiple) { $('e-short-part').hidden = multiple; $('e-choice-part').hidden = !multiple; }
  function fillForm(w) {
    var multiple = w.format === 'multiple_choice';
    $('e-stem').value = w.stem; $('e-short').checked = !multiple; $('e-choice').checked = multiple;
    $('e-answer').value = multiple ? '' : w.answer; $('e-accept').value = w.accept.join('\\n'); $('e-reject').value = w.reject.join('\\n');
    LETTERS.forEach(function (l) { $('e-' + l).value = (w.choices || {})[l] || ''; $('r-' + l).checked = w.answerLetter === l; });
    showKind(multiple);
  }
  function readForm() {
    var multiple = $('e-choice').checked, w = { format: multiple ? 'multiple_choice' : 'short_answer', stem: squeeze($('e-stem').value), answer: '', accept: [], reject: [] };
    if (!multiple) { w.answer = squeeze($('e-answer').value); w.accept = lines($('e-accept').value); w.reject = lines($('e-reject').value); return w; }
    w.choices = {};
    LETTERS.forEach(function (l) { w.choices[l] = squeeze($('e-' + l).value); if ($('r-' + l).checked) w.answerLetter = l; });
    w.answer = w.answerLetter ? w.choices[w.answerLetter] : '';
    return w;
  }
  function edited() {
    var c = cards[at], d = mine(c), w = readForm();
    if (keyOf(w) === keyOf(c.words) && w.format === c.words.format) delete d.edit; else d.edit = w;
    keep();
  }
  function changeKind() {
    var c = cards[at], multiple = $('e-choice').checked;
    // Start the other kind from what the question has: its answer as the right choice, or the right choice as its answer.
    if (multiple && !LETTERS.some(function (l) { return $('e-' + l).value; })) { $('e-W').value = $('e-answer').value; $('r-W').checked = true; }
    if (!multiple && !$('e-answer').value) $('e-answer').value = c.words.answer;
    showKind(multiple); edited();
  }
  function missing(w) {
    if (!w.stem) return 'The question is empty.';
    if (w.format !== 'multiple_choice') return w.answer ? '' : 'Write the answer.';
    if (LETTERS.some(function (l) { return !w.choices[l]; })) return 'Fill in all four choices, or undo your changes and ask for them in the note.';
    return w.answerLetter ? '' : 'Mark the right choice.';
  }
  function openEditor(open) { if (open && !shown) reveal(); $('edit').hidden = !open; $('edit-open').setAttribute('aria-expanded', String(open)); if (open) { fillForm(mine(cards[at]).edit || cards[at].words); $('e-stem').focus(); } }
  function section(title, items) { return items.length ? el('section', {}, [el('h3', { text: title }), el('ul', { 'class': 'rows' }, items)]) : null; }
  function done() { return cards.filter(function (c) { return mine(c).decision; }).length; }
  function count() {
    var seconds = cards.reduce(function (a, c) { return a + mine(c).seconds; }, 0), n = done();
    $('progress').textContent = n + ' of ' + cards.length + ' decided' + (n ? ', ' + Math.round(seconds / n) + ' seconds each' : '');
  }
  function chips() {
    var nav = $('list'); nav.textContent = '';
    var i = 0;
    data.groups.forEach(function (g) {
      if (!g.cards.length) return;
      nav.appendChild(el('h2', { text: g.label }));
      var row = el('div', { 'class': 'chips' });
      g.cards.forEach(function (c) {
        var n = i++, d = mine(c).decision;
        var b = el('button', { type: 'button', text: c.short, 'class': d || '', title: c.place + (d ? ', ' + d : ''), on: function () { go(n); } });
        if (n === at) b.setAttribute('aria-current', 'true');
        row.appendChild(b);
      });
      nav.appendChild(row);
    });
  }
  function draw() {
    var c = cards[at], d = mine(c), box = $('card');
    box.textContent = '';
    box.appendChild(el('div', { 'class': 'meta', text: c.place + ' · ' + c.about + ' · ' + c.id }));
    box.appendChild(el('p', { 'class': 'stem', text: c.stem }));
    if (c.choices.length) box.appendChild(el('ul', { 'class': 'choices' }, c.choices.map(function (x) { return el('li', { text: x }); })));
    if (!shown) box.appendChild(el('p', {}, [el('button', { type: 'button', 'class': 'primary', id: 'reveal', text: 'Show the answer and the checks (space)', on: reveal })]));
    else {
      box.appendChild(el('h3', { text: 'Answer' }));
      box.appendChild(el('p', { 'class': 'answer', text: c.answer }));
      c.why.forEach(function (w) { box.appendChild(el('p', { text: w })); });
      [
        section('Sources', c.sources.map(function (s) { return el('li', {}, [/^https?:/.test(s.url) ? el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.title || s.url }) : el('span', { text: s.title }), s.quote ? el('div', {}, [el('q', { text: s.quote })]) : null]); })),
        section('What the checks found', c.checks.map(function (k) { return el('li', { 'class': k.mark }, [el('b', { text: k.what }), el('span', { text: ': ' + k.text })]); })),
        c.changed ? section('It was changed, as ' + c.changed.by + ' asked', [el('li', {}, [el('b', { text: 'Before' }), el('span', { text: ': ' + c.changed.stem + ' — ' + c.changed.answer })]), c.changed.note ? el('li', {}, [el('b', { text: 'What they asked for' }), el('span', { text: ': ' + c.changed.note })]) : null]) : null,
        c.before ? section('It was mended', [el('li', {}, [el('b', { text: 'Before' }), el('span', { text: ': ' + c.before.stem + ' — ' + c.before.answer })]), el('li', {}, [el('b', { text: 'Why' }), el('span', { text: ': ' + c.before.reason })])]) : null,
        section('The closest DOE questions', c.closest.map(function (k) { return el('li', {}, [el('span', { text: k.question }), el('div', { 'class': 'note', text: k.id + ': ' + k.compare })]); }))
      ].forEach(function (s) { if (s) box.appendChild(s); });
    }
    $('note').value = d.note;
    $('message').textContent = '';
    ['approved', 'change', 'rejected', 'unsure'].forEach(function (k) { $(k).setAttribute('aria-pressed', String(d.decision === k)); });
    chips(); count();
  }
  function reveal() { shown = true; draw(); }
  function go(n) {
    at = (n + cards.length) % cards.length; shown = state.showAnswers || !!mine(cards[at]).decision || !!mine(cards[at]).edit; draw();
    var edit = mine(cards[at]).edit; $('edit').hidden = !edit; $('edit-open').setAttribute('aria-expanded', String(!!edit)); if (edit) fillForm(edit);
    window.scrollTo(0, 0);
  }
  function decide(kind) {
    var c = cards[at], d = mine(c);
    d.note = $('note').value.trim();
    if (kind === 'approved' && d.edit) { $('message').textContent = 'You have changed the words. Press "Needs a change" to have your version checked, or undo your changes.'; return; }
    if (kind === 'approved' && c.blocked.length) { $('message').textContent = 'It cannot be approved as it stands: ' + c.blocked.join(' ') + ' Change it or reject it.'; return; }
    if (kind === 'change' && d.edit && missing(d.edit)) { $('message').textContent = missing(d.edit); return; }
    if ((kind === 'rejected' || (kind === 'change' && !d.edit)) && !d.note) { $('message').textContent = kind === 'change' ? 'Edit the words, or say in the note what should change, then press it again.' : 'Say why, then press it again.'; $('note').focus(); return; }
    d.decision = kind; keep();
    for (var i = 1; i <= cards.length; i++) if (!mine(cards[(at + i) % cards.length]).decision) return go(at + i);
    draw();
    $('message').textContent = 'Every question is decided. Save the decisions to a file.';
  }
  function save() {
    if (!state.by.trim()) { $('by').focus(); $('message').textContent = 'Write your name at the top first: it is recorded with each decision.'; return; }
    var out = { review: data.name, by: state.by.trim(), savedAt: new Date().toISOString(), decisions: cards.filter(function (c) { return mine(c).decision; }).map(function (c) { var d = mine(c); var out = { id: c.id, rev: c.rev, hash: c.hash, decision: d.decision, seconds: Math.round(d.seconds), note: d.note }; if (d.decision === 'change' && d.edit) out.edit = d.edit; return out; }) };
    var a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })), download: 'decisions-' + data.name + '.json' });
    document.body.appendChild(a); a.click(); a.remove();
  }
  $('by').value = state.by; $('by').addEventListener('input', function () { state.by = this.value; keep(); });
  $('answers').checked = state.showAnswers; $('answers').addEventListener('change', function () { state.showAnswers = this.checked; if (this.checked) shown = true; keep(); draw(); });
  $('note').addEventListener('input', function () { mine(cards[at]).note = this.value; keep(); });
  ['approved', 'change', 'rejected', 'unsure'].forEach(function (k) { $(k).addEventListener('click', function () { decide(k); }); });
  $('save').addEventListener('click', save);
  $('edit-open').addEventListener('click', function () { openEditor($('edit').hidden); });
  $('undo').addEventListener('click', function () { delete mine(cards[at]).edit; keep(); openEditor(false); $('message').textContent = ''; $('edit-open').focus(); });
  ['e-stem', 'e-answer', 'e-accept', 'e-reject'].concat(LETTERS.map(function (l) { return 'e-' + l; })).forEach(function (id) { $(id).addEventListener('input', edited); });
  LETTERS.forEach(function (l) { $('r-' + l).addEventListener('change', edited); });
  ['e-short', 'e-choice'].forEach(function (id) { $(id).addEventListener('change', changeKind); });
  ['keydown', 'pointerdown', 'pointermove', 'wheel'].forEach(function (e) { addEventListener(e, function () { active = Date.now(); }, { passive: true }); });
  document.addEventListener('keydown', function (e) {
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    var key = e.key.toLowerCase(), act = { ' ': shown ? null : reveal, a: function () { decide('approved'); }, c: function () { decide('change'); }, r: function () { decide('rejected'); }, u: function () { decide('unsure'); }, e: function () { openEditor($('edit').hidden); }, arrowright: function () { go(at + 1); }, arrowleft: function () { go(at - 1); } }[key];
    if (act) { e.preventDefault(); act(); }
  });
  // The clock runs while the page is in view and someone is at it: a break of two minutes stops it.
  setInterval(function () { if (document.visibilityState === 'visible' && Date.now() - active < 120000) { mine(cards[at]).seconds += 1; if (mine(cards[at]).seconds % 5 === 0) { keep(); count(); } } }, 1000);
  if (!cards.length) { $('card').textContent = 'There is nothing to review.'; return; }
  go(Math.max(0, cards.findIndex(function (c) { return !mine(c).decision; })));
})();
`;

/** Data inside a page's script element: "</script>" in a question must not end it. */
const embed = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');

/** The review page of a run: its rounds in reading order, then the spares. `name` names the file of decisions it saves; `title` says what is on it. */
export function reviewPage(name: string, groups: ReadonlyArray<{ label: string; records: readonly BankRecord[] }>, lookup: Lookup, rules?: CheckContext, title = name): string {
  const data = { name, groups: groups.map((g) => ({ label: g.label, cards: g.records.map((r) => card(r, g.label === 'Spares' ? 'Spare' : g.label, lookup, rules)) })) };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reviewing ${title}</title>
<style>${STYLE}</style>
</head>
<body>
<header>
<h1>Reviewing ${title}</h1>
<span id="progress" role="status"></span>
<span class="grow"></span>
<label><input type="checkbox" id="answers"> Show answers at once</label>
<label>Your name <input id="by" autocomplete="name" size="16"></label>
<button type="button" class="primary" id="save">Save decisions</button>
</header>
<main>
<nav id="list" aria-label="Questions"></nav>
<div>
<article id="card" aria-live="polite"></article>
<div class="decide">
<label for="note">Note (needed for a rejection, and for a change you do not make yourself)</label>
<textarea id="note" rows="2"></textarea>
<fieldset id="edit" hidden>
<legend>Your version</legend>
<label for="e-stem">Question</label>
<textarea id="e-stem" rows="4"></textarea>
<div class="row">
<label><input type="radio" name="e-format" id="e-short"> Short answer</label>
<label><input type="radio" name="e-format" id="e-choice"> Multiple choice</label>
</div>
<div id="e-short-part">
<label for="e-answer">Answer</label>
<input type="text" id="e-answer">
<label for="e-accept">Also accept, one to a line</label>
<textarea id="e-accept" rows="2"></textarea>
<label for="e-reject">Do not accept, one to a line</label>
<textarea id="e-reject" rows="2"></textarea>
</div>
<div id="e-choice-part" hidden>
<label>Choices, with the right one marked</label>
${LETTERS.map((l) => `<div class="row"><label><input type="radio" name="e-right" id="r-${l}"> ${l}</label><input type="text" id="e-${l}" aria-label="Choice ${l}"></div>`).join('\n')}
</div>
<p><button type="button" id="undo">Undo my changes</button></p>
</fieldset>
<div class="buttons">
<button type="button" id="approved" class="approved">Approve <kbd>A</kbd></button>
<button type="button" id="edit-open" aria-expanded="false" aria-controls="edit">Edit the words <kbd>E</kbd></button>
<button type="button" id="change" class="change">Needs a change <kbd>C</kbd></button>
<button type="button" id="rejected" class="rejected">Reject <kbd>R</kbd></button>
<button type="button" id="unsure" class="unsure">Unsure <kbd>U</kbd></button>
</div>
<div class="message" id="message" role="alert"></div>
</div>
</div>
</main>
<script type="application/json" id="data">${embed(data)}</script>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------ */
/* Reading the decisions back                                          */
/* ------------------------------------------------------------------ */

export interface Decision {
  id: string;
  rev: number;
  hash: string;
  decision: 'approved' | 'change' | 'rejected' | 'unsure';
  seconds: number;
  note: string;
  /** With "change": the question's new words, when the person typed them. */
  edit?: QuestionEdit;
}

export interface DecisionFile {
  review: string;
  by: string;
  savedAt: string;
  decisions: Decision[];
}

/** New words as they came from the page, or null when they are not a whole question. */
function wholeEdit(edit: Partial<QuestionEdit>): QuestionEdit | null {
  const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
  const list = (v: unknown) => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);
  const stem = text(edit.stem);
  if (edit.format === 'multiple_choice') {
    const choices = Object.fromEntries(LETTERS.map((l) => [l, text(edit.choices?.[l])])) as NonNullable<QuestionEdit['choices']>;
    const letter = LETTERS.find((l) => l === edit.answerLetter);
    // The answer line's own text is worked out from the marked choice (checks.ts, tidy).
    return stem && letter && LETTERS.every((l) => choices[l]) ? { format: 'multiple_choice', stem, choices, answerLetter: letter, answer: '', accept: [], reject: [] } : null;
  }
  return stem && text(edit.answer) ? { format: 'short_answer', stem, answer: text(edit.answer), accept: list(edit.accept), reject: list(edit.reject) } : null;
}

/** The form a question has, by its words. */
export const formOf = (q: Pick<QuestionText, 'format' | 'stem'>): Form => (isIdentifyAll(q.stem) ? 'identify_all' : isRank(q.stem) ? 'rank' : q.format);

/** A question with a person's new words in it, ready for the checks. An Energy question keeps the dated item its opening rests on. */
export function editedDraft(r: BankRecord, edit: QuestionEdit): Draft {
  const question: QuestionText = { kind: r.question.kind, subject: r.question.subject, ...edit };
  const item = r.slot?.newsId ? r.sources.find((s) => s.published) : undefined;
  return tidy({ question, level: r.level, ...(r.slot ? { tier: r.slot.tier } : {}), form: formOf(question), ...(item ? { sources: [{ title: item.title, url: item.url, published: item.published! }] } : {}), ...(r.asOf ? { asOf: r.asOf } : {}) }).draft;
}

/**
 * The ledger with a person's decisions in it, and those that could not be used. A rejected question leaves its round.
 * One that needs a change is not approved: it waits, with its new words or what was asked, for revise.ts.
 */
export function withDecisions(records: readonly BankRecord[], file: DecisionFile): { records: BankRecord[]; refused: Array<{ id: string; why: string }> } {
  if (!file.by?.trim()) throw new Error('The decisions do not say who made them.');
  const refused: Array<{ id: string; why: string }> = [];
  const byId = new Map(records.map((r) => [r.id, r]));
  for (const d of file.decisions) {
    const r = byId.get(d.id);
    const why = !r ? 'it is not in the ledger' : r.released.length ? 'it has been released' : questionHash(r.question) !== d.hash ? 'its words have changed since' : r.status === 'rejected' && !r.review ? 'it was rejected by a check' : null;
    if (why || !r) {
      refused.push({ id: d.id, why: why ?? '' });
      continue;
    }
    const edit = d.decision === 'change' && d.edit ? wholeEdit(d.edit) : null;
    if (d.decision === 'change' && (d.edit ? !edit : !d.note?.trim())) {
      refused.push({ id: d.id, why: d.edit ? 'its new words are not a whole question' : 'it does not say what should change' });
      continue;
    }
    const review = { by: file.by.trim(), at: file.savedAt, seconds: d.seconds, ...(d.note ? { note: d.note } : {}) };
    const { ended: _ended, ...rest } = r;
    if (d.decision === 'approved') byId.set(d.id, { ...rest, status: r.place ? 'approved' : 'spare', review: { ...review, decision: 'approved' } });
    else if (d.decision === 'rejected') byId.set(d.id, { ...rest, status: 'rejected', ended: { step: 'review', reason: d.note || 'Rejected by the reviewer.' }, review: { ...review, decision: 'rejected' } });
    else byId.set(d.id, { ...rest, status: r.place ? 'placed' : 'spare', review: { ...review, decision: d.decision, ...(edit ? { edit } : {}) } });
  }
  return { records: records.map((r) => byId.get(r.id)!), refused };
}

/** What is wanted of one question by someone who reads a round before its reviewer does. */
export interface Note {
  id: string;
  /** "keep" takes back a note that revise.ts has not acted on yet. */
  do: 'change' | 'reject' | 'keep';
  why: string;
  /** With "change": the parts that get new words, as they are to stand. Without it the writer makes the change, from `why`. */
  words?: Partial<QuestionEdit>;
}

const PARTS: ReadonlyArray<keyof QuestionEdit> = ['format', 'stem', 'answer', 'accept', 'reject', 'choices', 'answerLetter'];

/**
 * The ledger with changes asked for, or questions rejected, anywhere but on the page: by whoever reads a round before its
 * reviewer does, or by the reviewer in a chat. All of the notes are taken or none, and one that cannot be used is said.
 * New words that break a house rule are no use to anyone. The words a person has approved are theirs: only a note of
 * their own touches them.
 */
export function decideBefore(records: readonly BankRecord[], notes: readonly Note[], by: string, rules: CheckContext, at = new Date().toISOString()): BankRecord[] {
  if (!by.trim()) throw new Error('--by says who asks.');
  if (!Array.isArray(notes) || notes.length === 0) throw new Error('The notes are a list of { "id", "do": "change", "reject" or "keep", "why", and "words" if the new words are known }.');
  const wrong: string[] = [];
  const kept = new Set<string>();
  /** Whether a note on it can be taken back: it is this person's, and nothing stands in the place it had. */
  const standing = (r: BankRecord) => (r.review?.decision === 'change' || r.review?.decision === 'rejected') && r.review.by === by.trim() && !records.some((x) => x.id !== r.id && x.status !== 'rejected' && r.place && x.place?.round === r.place.round && x.place.slot === r.place.slot);
  const decisions = notes.flatMap((n): Decision[] => {
    const r = records.find((x) => x.id === n.id);
    const strange = Object.keys(n.words ?? {}).filter((k) => !PARTS.includes(k as keyof QuestionEdit));
    const why = !r
      ? 'it is not in the ledger'
      : r.review?.decision === 'approved' && r.review.by !== by.trim()
        ? `${r.review.by} has approved it in these words. Ask them first: they can change or reject it on the review page`
        : notes.filter((m) => m.id === n.id).length > 1
          ? 'it has more than one note'
          : !['change', 'reject', 'keep'].includes(n.do)
            ? '"do" is "change", "reject" or "keep"'
            : n.do === 'keep' && r && !standing(r)
              ? 'it has no note of yours to take back, or its place has been filled since'
              : !n.why?.trim()
                ? '"why" is empty'
                : strange.length
                  ? `"words" may hold ${PARTS.join(', ')}, and not ${strange.join(', ')}`
                  : null;
    if (why || !r) {
      wrong.push(`${n.id}: ${why}.`);
      return [];
    }
    if (n.do === 'keep') {
      kept.add(r.id);
      return [];
    }
    const now = wordsOf(r.question);
    const edit = n.do === 'change' && n.words ? { ...now, ...n.words, ...(n.words.choices ? { choices: { ...now.choices, ...n.words.choices } as NonNullable<QuestionEdit['choices']> } : {}) } : undefined;
    return [{ id: n.id, rev: r.rev, hash: questionHash(r.question), decision: n.do === 'reject' ? 'rejected' : 'change', seconds: 0, note: n.why.trim(), ...(edit ? { edit } : {}) }];
  });
  const { records: after, refused } = withDecisions(records, { review: '', by, savedAt: at, decisions });
  for (const r of refused) wrong.push(`${r.id}: ${r.why}.`);
  for (const d of decisions) {
    const r = after.find((x) => x.id === d.id)!;
    const errors = r.review?.edit ? checkQuestion(editedDraft(r, r.review.edit), rules).filter((f) => f.level === 'error') : [];
    if (errors.length) wrong.push(`${d.id}: the new words break a house rule. ${errors.map((f) => f.message).join(' ')}`);
  }
  if (wrong.length) throw new Error(`Nothing was noted, because of:\n  ${wrong.join('\n  ')}`);
  return after.map((r) => {
    if (!kept.has(r.id)) return r;
    const { review: _review, ended: _ended, ...rest } = r;
    return { ...rest, status: r.place ? 'placed' : 'spare' };
  });
}

/** What a review came to: how many of each decision, and the time it took. */
export function reviewCounts(file: DecisionFile) {
  const n = (kind: Decision['decision']) => file.decisions.filter((d) => d.decision === kind).length;
  const seconds = file.decisions.map((d) => d.seconds);
  return { questions: file.decisions.length, approved: n('approved'), change: n('change'), rejected: n('rejected'), unsure: n('unsure'), minutes: Math.round(seconds.reduce((a, s) => a + s, 0) / 6) / 10, medianSeconds: median(seconds) };
}

async function main(): Promise<void> {
  const value = (name: string) => {
    const i = process.argv.indexOf(`--${name}`);
    return i >= 0 ? process.argv[i + 1] : undefined;
  };
  const again = value('write');
  if (again) {
    const plan = path.join(BANK_DIR, 'runs', again, 'plan.json');
    if (!existsSync(plan)) throw new Error(`There is no run "${again}".`);
    // Loaded here: packet.ts takes the page from this file.
    const { writeRounds } = await import('./packet');
    const dir = path.join(BANK_DIR, 'rounds', again);
    const page = writeRounds(dir, JSON.parse(readFileSync(plan, 'utf8')), readLedger(LEDGER_FILE));
    console.log(`Packets: ${dir}\n${page ? `To read: ${path.join(dir, page)}` : 'Every question is decided.'}`);
    return;
  }
  // What the free checks say of new words, before anything is paid for.
  const rules = { profile: loadProfile(), labs: loadLabs() };
  const broken = (r: BankRecord) => {
    const errors = r.review?.edit ? checkQuestion(editedDraft(r, r.review.edit), rules).filter((f) => f.level === 'error') : [];
    if (errors.length) console.log(`  The new words of ${r.id} break a house rule: ${errors.map((f) => f.message).join(' ')}`);
  };
  const listed = value('list');
  if (listed) {
    const file = path.join(BANK_DIR, 'runs', listed, 'plan.json');
    if (!existsSync(file)) throw new Error(`There is no run "${listed}".`);
    const [{ runGroups, undecided }, { loadLibrary }] = await Promise.all([import('./packet'), import('./library')]);
    const library = new Map(loadLibrary().map((x) => [x.question.id, x.question]));
    const all = runGroups(JSON.parse(readFileSync(file, 'utf8')), readLedger(LEDGER_FILE));
    const cards = (process.argv.includes('--all') ? all : undecided(all)).flatMap((x) => x.records.map((r) => card(r, x.label === 'Spares' ? 'Spare' : x.label, (id) => library.get(id), rules)));
    console.log(`${cards.length} questions. They are unreleased: keep them out of chats, commits and pull requests.\n\n${cards.map(listText).join('\n\n')}`);
    return;
  }
  const noted = value('notes');
  if (noted) {
    const notes = JSON.parse(readFileSync(noted, 'utf8')) as Note[];
    const after = decideBefore(readLedger(LEDGER_FILE), notes, value('by') ?? '', rules);
    writeLedger(after);
    const n = (what: Note['do']) => notes.filter((x) => x.do === what).length;
    console.log(`Noted: ${n('change')} to change, ${n('reject')} rejected${n('keep') ? `, ${n('keep')} notes taken back` : ''}. Next: npm run gen:revise -- --name ${after.find((r) => r.id === notes[0]!.id)!.made.run} --dry, and then without --dry (makes the changes, fills the places and checks what is new; paid)`);
    return;
  }
  const from = value('read');
  if (!from || !existsSync(from)) throw new Error('Usage: npx tsx scripts/gen/review.ts --read <the decisions file the review page saved>, --list <a run>, --notes <a file of what to change or reject>, or --write <a run>');
  const file = JSON.parse(readFileSync(from, 'utf8')) as DecisionFile;
  const { records, refused } = withDecisions(readLedger(LEDGER_FILE), file);
  writeLedger(records);
  const c = reviewCounts(file);
  console.log(`${c.questions} decisions by ${file.by}: ${c.approved} approved, ${c.change} need a change, ${c.rejected} rejected, ${c.unsure} unsure. ${c.minutes} minutes, ${c.medianSeconds} seconds for the middle question.`);
  for (const r of refused) console.log(`  Not used: ${r.id}, because ${r.why}.`);
  const used = new Set(file.decisions.map((d) => d.id));
  const waiting = records.filter((r) => used.has(r.id) && r.review?.decision === 'change');
  for (const r of waiting) broken(r);
  if (waiting.length + c.rejected) console.log(`Next: npm run gen:revise -- --name ${file.review.replace(/-review-\d+$/, '')}   (checks the changes and fills the places of what was rejected; paid)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
