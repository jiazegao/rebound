/**
 * Putting a round together (plan step 9): plain code that picks one question for each slot under the rules no check of
 * a single question can apply, and says what is still wrong with the round.
 *
 *  - no two questions of the season's rounds share an answer or its key term;
 *  - each category's questions are on at least four topics, and no topic fills more than two slots (an Energy question's
 *    topic is its area of science, news.ts);
 *  - at most half the calculations reuse the method of a DOE question, and none has a DOE question's numbers;
 *  - the mean difficulty rating of the toss-ups, and of the bonuses, is within a quarter point of what the same rater
 *    gave DOE's own of the tier, category by category, and some questions are rated 4 or more;
 *  - the median stem of the toss-ups, and of the bonuses, is within a fifth of DOE's;
 *  - and `checkRound` (checks.ts): key letters spread, the right choice not usually the longest, one NOT at most.
 *
 * Each slot takes the question written for it, the latest when there are several. A slot with none takes a spare of its category and kind. Then spares
 * are swapped in, one at a time, while that makes the round break fewer rules or break them by less.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { CoreSubject, Level, QuestionKind } from '../../src/core/schema';
import { checkRound, type CheckContext, type Finding } from './checks';
import { DATA_DIR } from './library';
import { TOPIC_LIMIT } from './plan';
import type { StyleProfile } from './profile';
import { contentWords, isIdentifyAll, isNumericAnswer, isRank, median, withoutGuides, wordCount } from './text';
import type { Draft, QuestionText, Slot, Tier } from './types';

/** A checked question that may go into a round. */
export interface Candidate {
  /** Its own name in the run. A slot that is tried twice has two candidates. */
  id: string;
  /** The slot it was written for: it can stand in any slot of the same category and kind. */
  slot: Slot;
  draft: Draft;
  rating: number | null;
  /** What it is on, for variety: its topic, or an Energy question's area of science. */
  area: string;
  /** The library question whose method it reuses, when the judge called it a template. */
  template?: { id: string; stem: string };
  /** No spare may take its place: a person has just asked for a change to it, and so wants to keep it. */
  fixed?: true;
}

/** What DOE's own questions measure, for the rules that compare. */
export interface Reference {
  /** The rater's mean for DOE's toss-ups and bonuses of the tier, by category. */
  rating: Record<QuestionKind, Record<CoreSubject, number>>;
  /** DOE's median stem, in words. */
  stems: { tossup: number; bonus: number };
}

export interface RoundFinding extends Finding {
  /** The slots a different question would mend, latest first; for a mean rating, those furthest off first. */
  slots?: string[];
  /** How many of them it takes: one, unless it says otherwise. */
  needed?: number;
  /** For a mean rating that is off: whether the questions in their places have to be harder or easier. */
  wanted?: 'harder' | 'easier';
  /** How far past the limit it is: 1 for a rule that is simply broken. */
  size: number;
}

/**
 * How far the mean rating of a round's toss-ups, or of its bonuses, may be from DOE's. The second pilot held only the
 * round's mean to this, and toss-ups half a point too hard passed behind bonuses that were not.
 */
export const RATING_MARGIN = 0.25;
/** A late round has at least this many questions rated 4 or more; DOE's have about eight of 46. */
export const HARD_QUESTIONS = 3;
export const STEM_MARGIN = 0.2;
export const TOPICS_NEEDED = 4;
export const TEMPLATE_SHARE = 0.5;
/** The size of a fault no gain elsewhere makes up for: an answer heard twice, or DOE's own numbers. */
const NEVER = 10;

/* ------------------------------------------------------------------ */
/* The rules                                                           */
/* ------------------------------------------------------------------ */

/** Words that many answers end or begin with, and that alone make no two answers the same: "kinetic energy" is not "binding energy". */
const COMMON = new Set('acid base energy force cell bond law effect theory reaction process number point wave current ion rate matter field system membrane star rock water gas metal light heat mass layer zone cycle disease function series theorem equation constant matrix'.split(' '));

/** Answers that only say which way or whether: like a number, "INCREASES" may be the answer twice and gives nothing away. */
const DIRECTION = new Set('increase increased decrease decreased rise fall stay remain same constant unchanged change slightly sharply higher lower greater smaller larger more less up down left right positive negative yes true false'.split(' '));

/** A crude singular, enough to match "lichens" with "lichen". */
const singular = (w: string) => (/(ss|us|is)$/.test(w) || w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/s$/, ''));

/** The words an answer is compared by, or none for a number, a direction and a list's item numbers, which may well come twice. */
export function answerTerms(q: QuestionText): Set<string> {
  if (isNumericAnswer(q) || isIdentifyAll(q.stem) || isRank(q.stem)) return new Set();
  const terms = new Set(contentWords(withoutGuides(q.answer)).map(singular));
  return [...terms].every((w) => DIRECTION.has(w)) ? new Set() : terms;
}

/** Whether two questions share an answer or its key term: the same words, or one answer inside the other ("ligase", "DNA ligase"). */
export function sameTerm(a: QuestionText, b: QuestionText): boolean {
  const x = answerTerms(a);
  const y = answerTerms(b);
  if (x.size === 0 || y.size === 0) return false;
  const [small, large] = x.size <= y.size ? [x, y] : [y, x];
  if (![...small].every((w) => large.has(w))) return false;
  return small.size === large.size || [...small].some((w) => !COMMON.has(w));
}

/** The numbers in a text, sorted: what a calculation is given. The 3 of "3x" counts, and the 2 of "H2O" does not. */
export function numbersIn(text: string): string {
  return [...withoutGuides(text).matchAll(/(?<![A-Za-z\d.])\d+(?:[.,]\d+)*/g)].map((m) => m[0].replace(/,/g, '')).sort().join(' ');
}

const isCalculation = (c: Candidate) => c.slot.skill === 'computation' || isNumericAnswer(c.draft.question);

const by = <K, V>(items: readonly V[], key: (v: V) => K): Map<K, V[]> => {
  const out = new Map<K, V[]>();
  for (const item of items) out.set(key(item), [...(out.get(key(item)) ?? []), item]);
  return out;
};

/** The mean rating DOE's questions would have in this mix of kinds and categories. */
export function expectedRating(placed: ReadonlyArray<Pick<Candidate, 'slot'>>, reference: Reference): number {
  return placed.reduce((a, c) => a + reference.rating[c.slot.kind][c.slot.subject], 0) / Math.max(1, placed.length);
}

export const meanRating = (placed: readonly Candidate[]): number | null => {
  const rated = placed.map((c) => c.rating).filter((r): r is number => typeof r === 'number');
  return rated.length ? rated.reduce((a, r) => a + r, 0) / rated.length : null;
};

/**
 * What is wrong with a round. `others` are the questions of the other rounds, which it may not share an answer with.
 * The rules on averages are applied to a whole round only, not to the handful of questions of a first try.
 */
export function roundFindings(placed: ReadonlyMap<string, Candidate>, others: readonly QuestionText[], ctx: CheckContext, reference: Reference | null): RoundFinding[] {
  const out: RoundFinding[] = [];
  const all = [...placed.entries()].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));
  const cs = all.map(([, c]) => c);
  const find = (code: string, message: string, size = 1, slots?: string[], more: Pick<RoundFinding, 'needed' | 'wanted'> = {}) => out.push({ level: 'error', code, message, size, ...(slots ? { slots } : {}), ...more });
  if (cs.length === 0) return out;

  all.forEach(([slot, c], i) => {
    const twin = all.slice(0, i).find(([, d]) => sameTerm(c.draft.question, d.draft.question));
    if (twin) find('same-answer', `${slot} and ${twin[0]} share an answer.`, NEVER, [slot, twin[0]]);
    else if (others.some((q) => sameTerm(c.draft.question, q))) find('same-answer', `${slot} shares its answer with a question of another round.`, NEVER, [slot]);
    if (c.template && isCalculation(c) && numbersIn(c.template.stem).includes(' ') && numbersIn(c.template.stem) === numbersIn(c.draft.question.stem)) find('doe-numbers', `${slot} has the numbers of ${c.template.id}.`, NEVER, [slot]);
  });

  for (const [subject, group] of by(cs, (c) => c.slot.subject)) {
    const areas = by(group, (c) => c.area);
    const crowded = [...areas].filter(([, g]) => g.length > TOPIC_LIMIT);
    for (const [area, g] of crowded) find('topic-crowded', `${g.length} ${subject} questions are on ${area}; ${TOPIC_LIMIT} at most.`, g.length - TOPIC_LIMIT, all.filter(([, c]) => g.includes(c)).map(([s]) => s).reverse());
    if (group.length >= 6 && areas.size < TOPICS_NEEDED) find('topic-variety', `The ${subject} questions are on ${areas.size} topics; at least ${TOPICS_NEEDED} are wanted.`, TOPICS_NEEDED - areas.size);
  }

  const calculations = cs.filter(isCalculation);
  const templates = calculations.filter((c) => c.template);
  if (calculations.length >= 6 && templates.length > TEMPLATE_SHARE * calculations.length) find('template-share', `${templates.length} of ${calculations.length} calculations reuse the method of a DOE question; half at most.`, templates.length - TEMPLATE_SHARE * calculations.length, all.filter(([, c]) => templates.includes(c)).map(([s]) => s).reverse());

  const whole = cs.length >= 30;
  if (whole && reference) {
    for (const kind of ['tossup', 'bonus'] as const) {
      const mine = all.filter(([, c]) => c.slot.kind === kind);
      const mean = meanRating(mine.map(([, c]) => c));
      if (mean === null) continue;
      const expected = expectedRating(mine.map(([, c]) => c), reference);
      const off = mean - expected;
      if (Math.abs(off) <= RATING_MARGIN) continue;
      // The questions furthest to the wrong side come first: another in the place of one of them mends the most, about two points of the sum.
      const worst = [...mine].sort(([, a], [, b]) => Math.sign(off) * ((b.rating ?? expected) - (a.rating ?? expected))).map(([slot]) => slot);
      find('rating-mean', `The ${kind === 'tossup' ? 'toss-ups' : 'bonuses'} have a mean rating of ${mean.toFixed(2)}; DOE's in the same mix of categories have ${expected.toFixed(2)}, and ${RATING_MARGIN} either way is allowed.`, 1 + (Math.abs(off) - RATING_MARGIN) * 20, worst, { needed: Math.ceil(((Math.abs(off) - RATING_MARGIN) * mine.length) / 2), wanted: off > 0 ? 'easier' : 'harder' });
    }
    const hard = cs.filter((c) => (c.rating ?? 0) >= 4).length;
    if (cs[0]!.slot.tier === 'late' && hard < HARD_QUESTIONS) find('rating-hard', `${hard} questions are rated 4 or more; a late round has at least ${HARD_QUESTIONS}.`, HARD_QUESTIONS - hard);
  }
  if (whole && reference) {
    for (const kind of ['tossup', 'bonus'] as const) {
      const mid = median(cs.filter((c) => c.slot.kind === kind).map((c) => wordCount(c.draft.question.stem)));
      const usual = reference.stems[kind];
      const off = Math.abs(mid - usual) / usual;
      if (off > STEM_MARGIN) find('stem-median', `The ${kind === 'tossup' ? 'toss-ups' : 'bonuses'} have a median of ${mid} words; DOE's have ${usual}, and a fifth either way is allowed.`, 1 + (off - STEM_MARGIN) * 20);
    }
  }
  for (const f of checkRound(cs.map((c) => c.draft), ctx)) out.push({ ...f, size: f.level === 'error' ? 1 : 0.2 });
  return out;
}

/* ------------------------------------------------------------------ */
/* Placing                                                             */
/* ------------------------------------------------------------------ */

export interface Assembled {
  /** The question in each filled slot, by slot id. */
  placed: Map<string, Candidate>;
  /** Checked questions left over, for the reviewer to fall back on. */
  spares: Candidate[];
  /** Slots no question could be found for. */
  empty: Slot[];
  findings: RoundFinding[];
}

const penalty = (findings: readonly RoundFinding[]) => findings.reduce((a, f) => a + f.size, 0);
/** Whether a question may stand in a slot: it is of the same category and kind. */
export const fits = (c: Candidate, slot: Slot) => c.slot.subject === slot.subject && c.slot.kind === slot.kind;

/** A round as it stands: its slots, and the question in each that is filled. */
export interface InHand {
  slots: readonly Slot[];
  placed: Map<string, Candidate>;
}

/**
 * Swap spares into some rounds, one at a time, while that makes the rounds together break fewer rules or break them by
 * less. The rounds and the spares are changed, and what is still wrong with each round comes back. Several rounds are
 * weighed at once, since one after another would give the first of them every good spare. `outside` are the questions
 * of other rounds yet, which none of these may share an answer with.
 */
export function swapSpares(rounds: readonly InHand[], spares: Candidate[], outside: readonly QuestionText[], ctx: CheckContext, reference: Reference | null): RoundFinding[][] {
  const look = (at = -1, slot = '', spare?: Candidate): RoundFinding[][] => {
    const all = rounds.map((r, i) => (i === at && spare ? new Map([...r.placed, [slot, spare]]) : r.placed));
    return all.map((placed, i) => roundFindings(placed, [...outside, ...all.flatMap((other, j) => (j === i ? [] : [...other.values()].map((c) => c.draft.question)))], ctx, reference));
  };
  const total = (findings: readonly RoundFinding[][]) => findings.reduce((a, f) => a + penalty(f), 0);
  let findings = look();
  // Each swap has to lower the total, so this ends; the best of all the single swaps is taken each time.
  while (spares.length && total(findings) > 0) {
    let best: { at: number; slot: Slot; spare: Candidate; findings: RoundFinding[][] } | null = null;
    for (const [at, round] of rounds.entries()) {
      for (const slot of round.slots) {
        const now = round.placed.get(slot.id);
        if (!now || now.fixed) continue;
        for (const spare of spares.filter((c) => fits(c, slot))) {
          const tried = look(at, slot.id, spare);
          if (total(tried) < total(best?.findings ?? findings) - 1e-9) best = { at, slot, spare, findings: tried };
        }
      }
    }
    if (!best) break;
    const { placed } = rounds[best.at]!;
    spares.push(placed.get(best.slot.id)!);
    placed.set(best.slot.id, best.spare);
    spares.splice(spares.indexOf(best.spare), 1);
    findings = best.findings;
  }
  return findings;
}

/** Fill a round's slots from its candidates, given latest first. The same candidates always give the same round. */
export function assembleRound(slots: readonly Slot[], candidates: readonly Candidate[], others: readonly QuestionText[], ctx: CheckContext, reference: Reference | null): Assembled {
  const placed = new Map<string, Candidate>();
  const spares = [...candidates];
  const take = (c: Candidate) => spares.splice(spares.indexOf(c), 1);
  for (const slot of slots) {
    const own = spares.find((c) => c.slot.id === slot.id);
    if (own) {
      placed.set(slot.id, own);
      take(own);
    }
  }
  for (const slot of slots) {
    if (placed.has(slot.id)) continue;
    const spare = spares.find((c) => fits(c, slot));
    if (!spare) continue;
    placed.set(slot.id, spare);
    take(spare);
  }
  const [findings] = swapSpares([{ slots, placed }], spares, others, ctx, reference) as [RoundFinding[]];
  return { placed, spares, empty: slots.filter((s) => !placed.has(s.id)), findings };
}

/** A DOE question a rater has scored, as the trials record it. */
export interface DoeRating {
  id: string;
  level: Level;
  tier: Tier;
  subject: CoreSubject;
  kind: QuestionKind;
  score: number | null;
}

/**
 * Every DOE question of a level and tier that a rater has scored, each once: its trial on the DOE sample
 * (doe-rate.<rater>.json) and the controls of each blind test since (doe-rate.<rater>.<run>.json, trials/blind.ts).
 */
export function doeRatings(level: Level, tier: Tier, rater: string, dir = path.join(DATA_DIR, 'trials')): Array<DoeRating & { score: number }> {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`doe-rate.${rater}.`) && f.endsWith('.json')).sort((a, b) => a.length - b.length || a.localeCompare(b)) : [];
  const rows = files.flatMap((f) => (JSON.parse(readFileSync(path.join(dir, f), 'utf8')) as { results: DoeRating[] }).results);
  const once = new Map<string, DoeRating & { score: number }>();
  for (const r of rows) if (r.level === level && r.tier === tier && r.score !== null && !once.has(r.id)) once.set(r.id, { ...r, score: r.score });
  return [...once.values()];
}

/**
 * What the rater gave DOE's own questions of a level and tier, by kind and category, and DOE's median stems. A rating
 * means something only beside the same rater's others.
 */
export function doeReference(level: Level, tier: Tier, rater: string, profile: StyleProfile, dir = path.join(DATA_DIR, 'trials')): Reference | null {
  const mine = doeRatings(level, tier, rater, dir);
  if (mine.length === 0) return null;
  const means = (kind: QuestionKind) => Object.fromEntries([...by(mine.filter((r) => r.kind === kind), (r) => r.subject)].map(([subject, rows]) => [subject, rows.reduce((a, r) => a + r.score, 0) / rows.length])) as Record<CoreSubject, number>;
  const rating: Reference['rating'] = { tossup: means('tossup'), bonus: means('bonus') };
  const rounds = profile.levels[level].perRound;
  return { rating, stems: { tossup: rounds.tossupStemMedian.mid, bonus: rounds.bonusStemMedian.mid } };
}
