/**
 * Sign-off by a person (plan step 10): the page a round is reviewed on, and reading the decisions back.
 *
 *   npx tsx scripts/gen/review.ts --write hs-late-1                    (write a finished run's packets and page again)
 *   npx tsx scripts/gen/review.ts --read decisions-hs-late-1.json      (npm run gen:review -- --read …)
 *
 * The page is one file that works without a network. It shows a question at a time as it will be read, keeps the answer
 * back until it is asked for, and then shows why the answer is right, the pages it rests on, what every check found and
 * the closest DOE questions. It times each question, because nobody has measured how long a review takes, and that is
 * what limits how many rounds can be made. Decisions are kept in the browser as they are made, and saved to a file.
 *
 * Reading them back writes each decision into the ledger. A question is approved only in the words it was approved in:
 * the page carries each one's fingerprint (hash.ts), and a decision on other words is refused.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS, SUBJECT_LABELS, type Question } from '../../src/core/schema';
import { answerLine } from '../../src/core/studio';
import type { CheckContext, Finding } from './checks';
import { checkQuestion } from './checks';
import { questionHash } from './hash';
import { BANK_DIR, LEDGER_FILE, readLedger, writeLedger } from './ledger';
import type { Judgment } from './steps/judge';
import type { SecondLook } from './steps/second';
import type { SourceCheck } from './steps/source';
import { median } from './text';
import type { BankRecord, CheckResult } from './types';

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
  why: string[];
  sources: Array<{ title: string; url: string; quote: string }>;
  checks: Line[];
  before: { stem: string; answer: string; reason: string } | null;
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
  for (const remark of r.remarks ?? []) out.push({ what: 'Remark', mark: 'note', text: remark });
  if (r.reasons?.problem) out.push({ what: 'The writer', mark: 'note', text: r.reasons.problem });
  return out;
}

export function card(r: BankRecord, group: string, lookup: Lookup, rules?: CheckContext): Card {
  const q = r.question;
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
    why: [r.reasons?.why ?? '', ...(r.reasons?.whyNot ?? []), r.reasons?.working ? `Working: ${r.reasons.working}` : ''].filter(Boolean),
    sources: r.sources.map((s) => ({ title: s.published ? `${s.title} (${s.published})` : s.title, url: s.url, quote: s.quote ?? '' })),
    checks: checkLines(r, rules),
    before: r.before ? { stem: r.before.question.stem, answer: answerLine(r.before.question), reason: r.before.reason } : null,
    closest: (judgment?.closest ?? []).flatMap((c) => {
      const found = c.id ? lookup(c.id) : undefined;
      return found ? [{ id: c.id, question: `${found.stem} — ${answerLine(found)}`, compare: c.compare }] : [];
    }),
  };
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
  function go(n) { at = (n + cards.length) % cards.length; shown = state.showAnswers || !!mine(cards[at]).decision; draw(); window.scrollTo(0, 0); }
  function decide(kind) {
    var c = cards[at], d = mine(c);
    d.note = $('note').value.trim();
    if ((kind === 'change' || kind === 'rejected') && !d.note) { $('message').textContent = kind === 'change' ? 'Say what should change, then press it again.' : 'Say why, then press it again.'; $('note').focus(); return; }
    d.decision = kind; keep();
    for (var i = 1; i <= cards.length; i++) if (!mine(cards[(at + i) % cards.length]).decision) return go(at + i);
    draw();
    $('message').textContent = 'Every question is decided. Save the decisions to a file.';
  }
  function save() {
    if (!state.by.trim()) { $('by').focus(); $('message').textContent = 'Write your name at the top first: it is recorded with each decision.'; return; }
    var out = { review: data.name, by: state.by.trim(), savedAt: new Date().toISOString(), decisions: cards.filter(function (c) { return mine(c).decision; }).map(function (c) { var d = mine(c); return { id: c.id, rev: c.rev, hash: c.hash, decision: d.decision, seconds: Math.round(d.seconds), note: d.note }; }) };
    var a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })), download: 'decisions-' + data.name + '.json' });
    document.body.appendChild(a); a.click(); a.remove();
  }
  $('by').value = state.by; $('by').addEventListener('input', function () { state.by = this.value; keep(); });
  $('answers').checked = state.showAnswers; $('answers').addEventListener('change', function () { state.showAnswers = this.checked; if (this.checked) shown = true; keep(); draw(); });
  $('note').addEventListener('input', function () { mine(cards[at]).note = this.value; keep(); });
  ['approved', 'change', 'rejected', 'unsure'].forEach(function (k) { $(k).addEventListener('click', function () { decide(k); }); });
  $('save').addEventListener('click', save);
  ['keydown', 'pointerdown', 'pointermove', 'wheel'].forEach(function (e) { addEventListener(e, function () { active = Date.now(); }, { passive: true }); });
  document.addEventListener('keydown', function (e) {
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    var key = e.key.toLowerCase(), act = { ' ': shown ? null : reveal, a: function () { decide('approved'); }, c: function () { decide('change'); }, r: function () { decide('rejected'); }, u: function () { decide('unsure'); }, arrowright: function () { go(at + 1); }, arrowleft: function () { go(at - 1); } }[key];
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

/** The review page of a run: its rounds in reading order, then the spares. */
export function reviewPage(name: string, groups: ReadonlyArray<{ label: string; records: readonly BankRecord[] }>, lookup: Lookup, rules?: CheckContext): string {
  const data = { name, groups: groups.map((g) => ({ label: g.label, cards: g.records.map((r) => card(r, g.label === 'Spares' ? 'Spare' : g.label, lookup, rules)) })) };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reviewing ${name}</title>
<style>${STYLE}</style>
</head>
<body>
<header>
<h1>Reviewing ${name}</h1>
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
<label for="note">Note (needed for a change or a rejection)</label>
<textarea id="note" rows="2"></textarea>
<div class="buttons">
<button type="button" id="approved" class="approved">Approve <kbd>A</kbd></button>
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
}

export interface DecisionFile {
  review: string;
  by: string;
  savedAt: string;
  decisions: Decision[];
}

/**
 * The ledger with a person's decisions in it, and those that could not be used. A rejected question leaves its round.
 * One that needs a change is not approved: it waits, with what was asked, until its new words have been checked.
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
    const review = { by: file.by.trim(), at: file.savedAt, seconds: d.seconds, ...(d.note ? { note: d.decision === 'change' ? `Change asked for: ${d.note}` : d.note } : {}) };
    const { ended: _ended, ...rest } = r;
    if (d.decision === 'approved') byId.set(d.id, { ...rest, status: r.place ? 'approved' : 'spare', review: { ...review, decision: 'approved' } });
    else if (d.decision === 'rejected') byId.set(d.id, { ...rest, status: 'rejected', ended: { step: 'review', reason: d.note || 'Rejected by the reviewer.' }, review: { ...review, decision: 'rejected' } });
    else byId.set(d.id, { ...rest, status: r.place ? 'placed' : 'spare', review: { ...review, decision: 'unsure' } });
  }
  return { records: records.map((r) => byId.get(r.id)!), refused };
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
    writeRounds(dir, JSON.parse(readFileSync(plan, 'utf8')), readLedger(LEDGER_FILE).filter((r) => r.made.run === again));
    console.log(`Packets and review page: ${dir}`);
    return;
  }
  const from = value('read');
  if (!from || !existsSync(from)) throw new Error('Usage: npx tsx scripts/gen/review.ts --read <the decisions file the review page saved>, or --write <a run>');
  const file = JSON.parse(readFileSync(from, 'utf8')) as DecisionFile;
  const { records, refused } = withDecisions(readLedger(LEDGER_FILE), file);
  writeLedger(records);
  const c = reviewCounts(file);
  console.log(`${c.questions} decisions by ${file.by}: ${c.approved} approved, ${c.change} need a change, ${c.rejected} rejected, ${c.unsure} unsure. ${c.minutes} minutes, ${c.medianSeconds} seconds for the middle question.`);
  for (const r of refused) console.log(`  Not used: ${r.id}, because ${r.why}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
