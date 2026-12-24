/**
 * Questions that list their choices in the stem: "Identify all of the following three elements that are noble gases:
 * 1) Neon; 2) Nitrogen; 3) Argon." Rule A-2 f lets a player answer with the numbers or the names. A name need only be
 * enough to tell the choices apart, and "all", "none" and "2 only" will do. So the answer checker reads the player's
 * answer and DOE's as the choices they pick, and compares those.
 */
import { normalizeText, samePluralWord, stripPronunciation } from './normalize';
import { parseIntegerList } from './numbers';

/* ---------------- what the question asks ---------------- */

const COUNTS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const COUNT = `(?:${COUNTS.join('|')}|[2-9])`;
const countOf = (word: string) => (COUNTS.indexOf(word.toLowerCase()) >= 0 ? COUNTS.indexOf(word.toLowerCase()) + 2 : Number(word));

/** "by number,", "by name or number,": what may stand between "identify" and "all". */
const BY = String.raw`(?:,? by (?:name|number|word)s?(?:,? (?:or|and) (?:name|number|word)s?)?,?)?`;
const ALL_OF = new RegExp(
  String.raw`\b(?:identify|name|list|give|state|indicate|find|select|choose|determine|specify)${BY} all\b(?! but| except)|\ball of the (?:\w+ )?following\b`,
  'i',
);
const WHICH_OF = new RegExp(String.raw`\bwhich (?:one or ones |${COUNT} )?of the (?:\w+ )?following\b|\bidentify (?:those|the ${COUNT}) that\b`, 'i');
const EXTREME = String.raw`(?:\w{2,}est|most|least)`;
/** Words that ask for a ranking. "In order to", "in second order reactions" and "the order Hymenoptera" don't. */
const RANKS = new RegExp(
  [
    String.raw`\b(?:rank|arrange|organize)\b|\b(?:order|sequence) the\b|\b(?:put|place)\b[^.?!:;]{0,120}\bin order\b`,
    String.raw`\bin order\b(?! to\b| that\b| for\b)|\b(?:in|list) (?:the |their )?(?!zero|first|second|third)\w+ order\b`,
    String.raw`\bfrom\b[^.?!:;]{0,80}\b${EXTREME}\b[^.?!:;]{0,80}\bto\b[^.?!:;]{0,80}\b${EXTREME}\b`,
  ].join('|'),
  'i',
);

/** Whether the question asks for whatever fits, one thing or several, so that the order of the answer is free. */
export const asksForAll = (stem: string): boolean =>
  !RANKS.test(stem) && (ALL_OF.test(stem) || (WHICH_OF.test(stem) && !/\brespective(?:ly)?\b/i.test(stem)));

/** Whether an answer picks from the choices, and does not say something about each: "How many …", "…, respectively". */
const asksToPick = (stem: string) =>
  RANKS.test(stem) ||
  ALL_OF.test(stem) ||
  WHICH_OF.test(stem) ||
  (/\b(?:which|identify|indicate|select|choose|where)\b/i.test(stem) && !/\bhow (?:many|much)\b|\brespective(?:ly)?\b|\bmatch\b|\beach\b|\bcategorize\b|\bclassify\b/i.test(stem));

/* ---------------- the choices ---------------- */

export interface Choices {
  /** The choices as the stem words them, in order: choice 1 is names[0]. */
  names: string[];
  /** Whether the stem numbers them. If not, only their names can pick them. */
  numbered: boolean;
}

const BREAK = /^$|[\s:;,.?]/;

/** Where "1)", "2)", … stand in the text, in turn. A ")" that closes a "(" of the text itself is none of them: "(x + 2)". */
function markers(stem: string): Array<{ from: number; to: number }> {
  const out: Array<{ from: number; to: number }> = [];
  let open = 0;
  for (let i = 0; i < stem.length; i++) {
    const next = String(out.length + 1);
    if (stem[i] === '(') {
      if (open === 0 && stem.startsWith(`(${next}) `, i) && BREAK.test(stem[i - 1] ?? '')) {
        out.push({ from: i, to: i + 3 });
        i += 2;
      } else open++;
    } else if (stem[i] === ')') {
      if (open > 0) open--;
      else if (stem[i - 1] === next && BREAK.test(stem[i - 2] ?? '')) out.push({ from: i - 1, to: i + 1 });
    }
  }
  return out;
}

const cleanName = (s: string) =>
  stripPronunciation(s)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(?:[\s;,.?!:]|\b(?:and\/or|and|or)$)+$/i, '');

/**
 * The choices a stem lists: numbered ones or, in DOE's older sets, a list after the last colon with as many entries as
 * the stem says: "all of the following 4 plants …: apple tree; tomato; maple tree; pumpkin".
 */
export function listedChoices(stem: string): Choices | null {
  // More than nine, and "12" could be a choice of its own.
  if (!asksToPick(stem) || /\b10\)/.test(stem)) return null;
  const at = markers(stem);
  if (at.length >= 2) {
    const names = at.map((m, i) => cleanName(stem.slice(m.to, at[i + 1]?.from)));
    return names.every(Boolean) ? { names, numbered: true } : null;
  }
  const stated = new RegExp(String.raw`\bfollowing (?:list of )?(${COUNT})\b|\bof the (${COUNT}) following\b`, 'i').exec(stem);
  if (!stated || !stem.includes(':')) return null;
  const tail = stem.slice(stem.lastIndexOf(':') + 1);
  for (const separator of [';', ',']) {
    const names = tail.split(separator).map((s) => cleanName(s.replace(/^\s*(?:and\/or|and|or)\s/i, '')));
    if (names.length === countOf(stated[1] ?? stated[2]!) && names.every(Boolean)) return { names, numbered: false };
  }
  return null;
}

/* ---------------- reading an answer as a pick ---------------- */

export interface Pick {
  /** Numbers of the choices, from 1, in the order the answer gives them. */
  list: number[];
  /** False when a name is misspelled, or is a few words of a long choice: probably that choice, but the player should say. */
  sure: boolean;
}

/** How a piece of an answer is compared with a name: the answer checker's own rules (judge.ts). */
export interface Compare {
  same: (said: string, name: string) => boolean;
  close: (said: string, name: string) => boolean;
}

/** Without the apostrophes, which normalizeText drops: "doesnt". */
const NEGATION = /\b(?:no|not|non|never|neither|nor|without|cannot|(?:ca|wo|is|are|was|were|do|does|did|has|have|had|could|should|would)nt)\b/;
/** Words that tell no choice from another by themselves. */
const EMPTY = /^(?:a|an|the|of|in|on|at|to|by|for|and|or|is|are|it|its|they|them|be|has|have|as|with|from|than|that|this|all|any|one)$/;

/** A choice of more words than this is a statement rather than a name. */
const LONG = 8;
const wordsOf = (s: string) => normalizeText(s).split(' ');
/** The same without articles: "extinction of dinosaurs" for "extinction of the dinosaurs". */
const bareWords = (s: string) => wordsOf(s).filter((w) => !/^(?:a|an|the)$/.test(w));

/** Whether what was said is some of a choice's words, as they stand in it: "maple" for "maple tree". */
function partOf(said: string, name: string): boolean {
  const few = bareWords(said);
  const words = bareWords(name);
  if (few.length > words.length || few.every((w) => EMPTY.test(w))) return false;
  // "change" is not short for "no change".
  if (NEGATION.test(words.join(' ')) && !NEGATION.test(few.join(' '))) return false;
  return words.some((_, i) => few.every((w, j) => i + j < words.length && samePluralWord(w, words[i + j]!)));
}

const THEM = '(?:them|these|those|the above|(?:the )?(?:following|choices|options|items|statements))';
const ALL = new RegExp(`^all(?: (?:of )?(?:${THEM}|the)?(?: ?(${COUNT})(?: of them)?)?)?$`, 'i');
const NONE = new RegExp(`^none(?: of ${THEM})?$`, 'i');
const ALL_BUT = /^(?:all|everything)(?: of them)? (?:but|except(?: for)?)(?: (?:numbers?|choices?))? (.+)$/i;

export interface ReadingOptions {
  /** The order is free, so "all", "none" and "all but 3" can answer the question. */
  free: boolean;
  /** For DOE's own answer line, where "0" is a number and not "none". */
  key?: boolean;
}

/** The choices an answer picks, in the order it gives them; null if it does not read as a pick of these choices. */
export function pickOf(answer: string, choices: Choices, compare: Compare, options: ReadingOptions): Pick | null {
  const { names, numbered } = choices;
  const every = names.map((_, i) => i + 1);
  const text = stripPronunciation(answer)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?]+$/, '')
    .replace(/^(?:only|just) | only$/gi, '')
    .replace(/^(?:number|choice|statement)s? (?=\d)/i, '');
  if (!text) return null;

  if (options.free) {
    const all = ALL.exec(text);
    if (all) return all[1] && countOf(all[1]) !== names.length ? null : { list: every, sure: true };
    if (NONE.test(text) || (!options.key && /^(?:0|zero)$/i.test(text) && !names.some((name) => compare.same(text, name)))) return { list: [], sure: true };
    const but = ALL_BUT.exec(text);
    if (but) {
      const left = pickOf(but[1]!, choices, compare, { ...options, free: false });
      return left && { list: every.filter((k) => !left.list.includes(k)), sure: left.sure };
    }
  }

  if (numbered) {
    // "1, 2, and 4", "1 2 4", and "124", which can mean nothing else with at most nine choices.
    const numbers = parseIntegerList(text) ?? (/^[1-9]+$/.test(text) ? [...text].map(Number) : null);
    if (numbers?.every((k) => k >= 1 && k <= names.length) && new Set(numbers).size === numbers.length) return { list: numbers, sure: true };
  }

  const only = (fits: (name: string) => boolean) => {
    const found = every.filter((k) => fits(names[k - 1]!));
    return found.length === 1 ? found[0]! : null;
  };
  /**
   * The one choice a piece of the answer names. The first round takes its number, its name or both ("1) neon"). The
   * second also takes some words of its name, enough to tell it from the others. The third takes the same of a long
   * choice, such as a statement, and a misspelled name.
   */
  const choiceOf = (piece: string, round: number, whole: boolean): number | null => {
    const number = numbered ? Number(/^\(?([1-9])\)?$/.exec(piece)?.[1]) : NaN;
    if (number <= names.length) return number;
    const both = numbered ? /^\(?([1-9])(?:\s*[).:=-]\s*|\s)(.+)$/.exec(piece) : null;
    const labelled = both && names[Number(both[1]) - 1];
    return (
      only((name) => compare.same(piece, name)) ??
      (labelled && (compare.same(both[2]!, labelled) || partOf(both[2]!, labelled)) ? Number(both[1]) : null) ??
      (round >= 2 ? only((name) => (round >= 3 || wordsOf(name).length <= LONG) && partOf(piece, name)) : null) ??
      (round >= 3 && whole ? only((name) => compare.close(piece, name)) : null)
    );
  };

  const cuts = [...text.matchAll(/\s*(?:[;,]\s*(?:and\s|&)?|&|\sand\s)\s*/gi)];
  const starts = [0, ...cuts.map((c) => c.index + c[0].length)];
  const ends = [...cuts.map((c) => c.index), text.length];
  // Longer than any list of these names: not worth trying every way to cut it.
  if (starts.length > 3 * names.length + 6) return null;
  const longest = Math.max(...names.map((name) => name.length)) + 10;
  // A name can hold a comma or an "and" of its own ("size and shape"), so the longest piece that names a choice is taken.
  const read = (i: number, taken: number[], round: number): number[] | null => {
    if (i === starts.length) return taken;
    for (let j = ends.length - 1; j >= i; j--) {
      const piece = text.slice(starts[i], ends[j]);
      // Several parts are one name only if all of them are in it: "a, b" is not "the B".
      if (piece.length > longest || wordsOf(piece).length <= j - i) continue;
      const choice = choiceOf(piece, round, i === j);
      const rest = choice && !taken.includes(choice) ? read(j + 1, [...taken, choice], round) : null;
      if (rest) return rest;
    }
    return null;
  };
  for (const round of [1, 2, 3]) {
    const list = read(0, [], round);
    if (list) return { list, sure: round < 3 };
  }
  return null;
}
