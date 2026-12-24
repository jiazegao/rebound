/**
 * What a question asks for, read from its words: everything that fits, a number of things, a ranking, the solutions of an
 * equation. The answer checker needs it to know whether the order of a list counts. Rule A-2 e: several answers are given
 * "in the respective order in which they were asked", so where the question puts them in no order, any will do.
 */

const COUNTS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** A small number, in words or as a digit. */
export const COUNT = `(?:${COUNTS.join('|')}|[2-9])`;
export const countOf = (word: string): number => (COUNTS.indexOf(word.toLowerCase()) >= 0 ? COUNTS.indexOf(word.toLowerCase()) + 2 : Number(word));

/** "by number,", "by name or number,": what may stand between "identify" and "all". */
const BY = String.raw`(?:,? by (?:name|number|word)s?(?:,? (?:or|and) (?:name|number|word)s?)?,?)?`;
const ALL_OF = new RegExp(
  String.raw`\b(?:identify|name|list|give|state|indicate|find|select|choose|determine|specify)${BY} (?:all|every)\b(?! but| except)|\ball of the (?:\w+ )?following\b`,
  'i',
);
const WHICH_OF = new RegExp(String.raw`\bwhich (?:one or ones |${COUNT} )?of the (?:\w+ )?following\b|\bidentify (?:those|the ${COUNT}) that\b`, 'i');

const EXTREME = String.raw`(?:\w{2,}est|\w*most|least|first|last)`;
/** Words that ask for a ranking. "In order to", "in second order reactions" and "the order Hymenoptera" don't. */
const RANKS = new RegExp(
  [
    String.raw`\b(?:rank|arrange|organize)\b|\b(?:order|sequence) the\b|\b(?:put|place)\b[^.?!:;]{0,120}\bin order\b`,
    String.raw`\bin order\b(?! to\b| that\b| for\b)|\b(?:in|list) (?:the |their )?(?!zero|first|second|third)\w+ order\b`,
    String.raw`\bfrom\b[^.?!:;]{0,80}\b${EXTREME}\b[^.?!:;]{0,80}\bto\b[^.?!:;]{0,80}\b${EXTREME}\b`,
  ].join('|'),
  'i',
);
/** "respectively", "each of", and pairs that are asked for one after the other: "the smallest and largest", "for x and y". */
const ONE_BY_ONE = new RegExp(
  String.raw`\brespective(?:ly)?\b|\b(?:for|of|in|from|by|to) each\b|\beach of\b|\b(?:${EXTREME}|initial|numerator) and (?:the )?(?:${EXTREME}|second|final|denominator)\b|\b(?:for|of) x and y\b`,
  'i',
);

/** Whether the question asks for whatever fits, one thing or several. */
export const asksForAll = (stem: string): boolean => !RANKS.test(stem) && (ALL_OF.test(stem) || (WHICH_OF.test(stem) && !/\brespective(?:ly)?\b/i.test(stem)));

/** Whether an answer picks from choices the question lists, and does not say something about each: "How many …", "…, respectively". */
export const asksToPick = (stem: string): boolean =>
  RANKS.test(stem) ||
  ALL_OF.test(stem) ||
  WHICH_OF.test(stem) ||
  (/\b(?:which|identify|indicate|select|choose|where)\b/i.test(stem) && !ONE_BY_ONE.test(stem) && !/\bhow (?:many|much)\b|\bmatch\b|\bcategorize\b|\bclassify\b/i.test(stem));

/** Whether the question itself puts its answers in an order. */
export const setsAnOrder = (stem: string): boolean => RANKS.test(stem) || ONE_BY_ONE.test(stem);

const ANY = String.raw`(?: (?:the|these|those|its|their|all|any|other|only|main|different))*`;
const NAMES = String.raw`(?:names?|terms?|types?|kinds?|forms?|formulas?) (?:of|for|given to)`;
const COUNTED = new RegExp(
  [
    String.raw`\b(?:what|which)(?: are| were)?${ANY} (${COUNT})\b`,
    String.raw`\b(?:name|give|identify|list|state|provide)${ANY} (${COUNT})\b`,
    String.raw`\b(?:what|which|name|give|identify|list|state|provide)(?: are| were)?(?: [\w-]+){0,4} ${NAMES}${ANY} (${COUNT})\b`,
  ].join('|'),
  'gi',
);

/** Hints of an order that settle nothing: "from the center to the edge", "two kinds of trees: those that … and those with …". */
const MAYBE_ORDERED = /\bfrom\b[^.?!:;]{0,80}\bto\b|:\s*(?:those|one|the)\b[^;]*\band\b/i;

/** Whether the question asks for so many things of one kind, in no order: "What two gases …", "the names of the three layers". */
export const asksForSeveral = (stem: string, count: number): boolean =>
  !setsAnOrder(stem) && !MAYBE_ORDERED.test(stem) && [...stem.matchAll(COUNTED)].some((m) => countOf(m[1] ?? m[2] ?? m[3]!) === count);

const SOLUTIONS = new RegExp(
  [
    String.raw`\bsolve\b[^.?!]{0,120}\bfor (?:real |integer |possible )*(?:values of )?[a-zθ]\b(?!,? and\b)`,
    String.raw`\b(?:solutions|roots|zeros|zeroes|[xyz]-intercepts|[xyz]-coordinates|foci|factors|quadrants|asymptotes|critical (?:numbers|points)|points of intersection)\b`,
    String.raw`\bpossible (?:[a-z-]+ )?(?:values|numbers|lengths|measures)\b|\bvalues (?:of|for) [a-zθ]\b(?!,? and\b)|\bdoes the graph\b[^.?!]{0,120}\b(?:cross|intersect)\b|\bat what times?\b`,
  ].join('|'),
  'i',
);

/** Whether the question asks for the solutions of something, or for the like: roots, x-intercepts, possible lengths. */
export const asksForSolutions = (stem: string): boolean => !setsAnOrder(stem) && !/\bhow many\b/i.test(stem) && SOLUTIONS.test(stem);

/** "(ACCEPT TWO)" or "Any two of the following:" before a list. "(ACCEPT 4.87)" after an answer is another answer. */
export const ANY_OF = new RegExp(String.raw`^\(?(?:accept|any) (${COUNT})(?:\)| of(?: the following)?\b):?\s*`, 'i');
/** How many of a longer list will do: "(ACCEPT TWO) …", "… (ACCEPT: any two)", or "Name two of them". Null when all are wanted. */
export function anyOfCount(answerLine: string, stem: string): number | null {
  const m =
    ANY_OF.exec(answerLine.trim()) ??
    new RegExp(String.raw`\bany (${COUNT})\)`, 'i').exec(answerLine) ??
    new RegExp(String.raw`\b(?:name|give|identify|list|state)(?: any| the (?:common |scientific )?names of)* (${COUNT}) of\b`, 'i').exec(stem);
  return m && countOf(m[1]!);
}
