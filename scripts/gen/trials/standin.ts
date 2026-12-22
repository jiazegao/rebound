/**
 * A stand-in for the Claude API, for the trials' tests: it answers each request from the request's own text,
 * so a trial's scoring can be proved right before any money is spent on it.
 */
import type Anthropic from '@anthropic-ai/sdk';
import type { BatchResult, Citation, ModelApi } from '../llm';

type Params = Anthropic.MessageCreateParamsNonStreaming;

/** A reply in words, as a step that searches or runs code gets: the text, the pages cited and the searches made. */
export class Said {
  constructor(
    readonly text: string,
    readonly citations: Citation[] = [],
    readonly searches = 0,
    /** How many times it "ran code" before answering. */
    readonly codeRuns = 0,
  ) {}
}

/** A request the model declines, as a safety classifier does: no text, and the category of the refusal. */
export class Refused {
  constructor(readonly category: string) {}
}

/** The tokens every stand-in reply reports. */
export const STAND_IN_USAGE = { input: 100, output: 400, thinking: 250, cacheRead: 700 };

/**
 * `answer` is given the request's user text, its system text and the whole request. What it returns becomes
 * the reply: a `Said` as it is, a `Refused` as a refusal, anything else as JSON (as a step that asks for a JSON
 * shape gets).
 */
export function standIn(answer: (user: string, system: string, params: Params) => unknown): ModelApi & { calls: number } {
  const message = (params: Params): Anthropic.Message => {
    const made = answer(String(params.messages[0]!.content), (params.system as Array<{ text: string }>)[0]!.text, params);
    const said = made instanceof Said ? made : new Said(made instanceof Refused ? '' : JSON.stringify(made));
    const citations = said.citations.map((c) => ({ type: 'web_search_result_location', url: c.url, title: c.title, cited_text: c.quote, encrypted_index: 'x' }));
    return {
      id: 'msg',
      type: 'message',
      role: 'assistant',
      model: params.model,
      content: [...Array.from({ length: said.codeRuns }, (_, i) => ({ type: 'server_tool_use', id: `srvtoolu_${i}`, name: 'bash_code_execution', input: {} })), { type: 'text', text: said.text, citations: citations.length ? citations : null }],
      stop_reason: made instanceof Refused ? 'refusal' : 'end_turn',
      stop_sequence: null,
      stop_details: made instanceof Refused ? { type: 'refusal', category: made.category, explanation: 'declined by rule' } : null,
      usage: { input_tokens: STAND_IN_USAGE.input, output_tokens: STAND_IN_USAGE.output, output_tokens_details: { thinking_tokens: STAND_IN_USAGE.thinking }, cache_creation_input_tokens: 0, cache_read_input_tokens: STAND_IN_USAGE.cacheRead, server_tool_use: said.searches ? { web_search_requests: said.searches } : null },
    } as unknown as Anthropic.Message;
  };
  let batch: Array<{ custom_id: string; params: Params }> = [];
  const api = {
    calls: 0,
    async create(params: Params) {
      api.calls += 1;
      return message(params);
    },
    async batchCreate(requests: Array<{ custom_id: string; params: Params }>) {
      batch = requests;
      api.calls += requests.length;
      return 'batch_1';
    },
    async batchEnded() {
      return { ended: true, processing: 0 };
    },
    async batchResults(): Promise<BatchResult[]> {
      return batch.map((r) => ({ id: r.custom_id, message: message(r.params) }));
    },
  };
  return api;
}

/* ------------------------------------------------------------------ */
/* A scripted pipeline: every step answered by rule                    */
/* ------------------------------------------------------------------ */

export interface Script {
  /** How the idea judge rules on a slot's n-th idea (1 to 3). By default the first repeats the library and the others do not. */
  idea?: (slot: string, n: number) => 'same' | 'reversed' | 'template' | 'related' | 'new';
  /** Slots whose first draft breaks a house rule and whose repair is sound. */
  brokenOnce?: ReadonlySet<string>;
  /** Slots whose draft and repair both break a house rule. */
  brokenTwice?: ReadonlySet<string>;
  /** Slots whose finished text the judge calls a repeat. */
  textRepeats?: ReadonlySet<string>;
  /** Slots the solver gets wrong. */
  solverWrong?: ReadonlySet<string>;
  /** Slots where the solver reports a fault in the question. */
  solverFlags?: ReadonlySet<string>;
  /** Short-answer slots where the solver also names two other answers: the key in other words, and a different one. */
  solverAlso?: ReadonlySet<string>;
  /** The difficulty score the rater gives, to every question or by slot. */
  rating?: number | ((slot: string) => number);
  /** The score it gives a slot's n-th idea; 3 by default. */
  ideaRating?: (slot: string, n: number) => number;
  /** The second solver's own mistakes and doubts; `slow` are slots it thinks need far too long. */
  second?: { wrong?: ReadonlySet<string>; flags?: ReadonlySet<string>; slow?: ReadonlySet<string> };
  /** Slots the first solver, too, thinks need far too long. */
  slow?: ReadonlySet<string>;
  /** Calculations that come out differently in code, or that no code was run for. */
  computeWrong?: ReadonlySet<string>;
  noCode?: ReadonlySet<string>;
  /** What the search for a source finds; it supports the answer line by default. */
  source?: Readonly<Record<string, 'contradicted' | 'not found'>>;
  /** Energy slots whose opening sentence is not true to the news item. */
  falseOpening?: ReadonlySet<string>;
  /** The second look's ruling, by slot; "key right" by default. An ambiguous question is offered a new stem. */
  ruling?: Readonly<Record<string, 'key right' | 'key wrong' | 'ambiguous'>>;
  /** The same for a question that has been mended. */
  rulingAfter?: Readonly<Record<string, 'key right' | 'key wrong' | 'ambiguous'>>;
  /** Ambiguous slots for which no fix is offered. */
  noFix?: ReadonlySet<string>;
  /** Slots whose first draft is sound and far too long, and whose shorter one is sound ('sound'), broken ('broken') or no shorter ('long'). */
  wordy?: Readonly<Record<string, 'sound' | 'broken' | 'long'>>;
  /** Drafts that say the same as an earlier one of the run: the judge calls the slot a repeat of the other. */
  sameAs?: Readonly<Record<string, string>>;
}

/** Words found in no other slot's question, so that two scripted questions are not near copies of each other. */
const unlike = (slot: string, n: number) => 'alpha beta gamma delta epsilon zeta theta kappa lambda sigma omega rho tau phi chi psi upsilon omicron'.split(' ').slice(0, n).map((w) => `${w}${slot}`).join(' ');

const none: ReadonlySet<string> = new Set();

/**
 * Answers every step of the flow by rule, for `standIn`: ideas, the idea screen, writing and repair, the text
 * screen, the blind solvers, the matcher, the recomputation, the source check, the second look and the rater. Each
 * question it "writes" names its slot, so the later steps can tell which slot they are looking at from the question
 * alone. The two solvers are sent the very same request, so the second is known by its model.
 */
export function scripted(script: Script = {}): (user: string, system: string, params?: { model: string }) => unknown {
  const slotIn = (text: string) => /\bslot ([0-9]*[a-z]?[tb][0-9]+)\b/.exec(text)?.[1] ?? '';
  const page = { url: 'https://en.wikipedia.org/wiki/Test', title: 'Test', quote: 'The page says so.' };
  return (user, system, params) => {
    if (system.includes('proposing ideas')) {
      const block = /<slots>\n([\s\S]*?)\n<\/slots>/.exec(user)![1]!;
      const slots = block.split('\n').map((line) => line.split(':')[0]!);
      return { ideas: slots.flatMap((slot) => [1, 2, 3].map((n) => ({ slot, answer: `Answer ${n} of slot ${slot}`, fact: `Fact ${n} about slot ${slot}.`, cue: `Cue ${n}.`, method: '' }))) };
    }
    if (system.includes('You check draft questions')) {
      const first = /<library>\n\[([^\]]+)\]/.exec(user)?.[1] ?? '';
      const idea = /Answer: Answer (\d) of slot (\S+)/.exec(user);
      const relation = idea ? (script.idea ?? ((_s: string, n: number) => (n === 1 ? 'same' : n === 2 ? 'related' : 'new')))(idea[2]!, Number(idea[1])) : (script.textRepeats ?? none).has(slotIn(user)) ? 'same' : 'new';
      const twin = idea ? undefined : script.sameAs?.[slotIn(user)];
      const closest = relation === 'new' ? [] : [{ id: first, tests: 'By rule.', compare: 'By rule.', relation }];
      // A twin is named only when the judge was shown it.
      if (twin && user.includes(`[${twin}]`)) closest.push({ id: twin, tests: 'By rule.', compare: 'The same fact.', relation: 'same' });
      return { tests: 'By rule.', closest };
    }
    if (system.includes('you write the question out in full')) {
      const line = /<slot>\n(.+)/.exec(user)![1]!;
      const slot = line.split(':')[0]!;
      const repair = user.includes('<your_draft>');
      const shorter = user.includes('Ask the same thing in about');
      const wordy = script.wordy?.[slot];
      const broken = (script.brokenTwice ?? none).has(slot) || (!repair && (script.brokenOnce ?? none).has(slot)) || (shorter && wordy === 'broken');
      const padding = wordy && (!shorter || wordy === 'long') ? ' whose name is said and said again in a round of questions' : '';
      const base = { choices: { W: '', X: '', Y: '', Z: '' }, letter: '', answer: '', accept: [], reject: [], why: 'By rule.', whyNot: [], working: '', choicesInOrder: false, timeTied: false, problem: '' };
      const lab = /^Laboratory: (.+)$/m.exec(user)?.[1];
      const opening = lab ? `Scientists at ${lab} are studying ${unlike(slot, 2)}. ` : '';
      // Stems run about as long as DOE's: 20 words for a toss-up, a few more for a bonus.
      const more = slot.includes('b') ? 4 : 0;
      if (line.includes('"Identify all"')) return { ...base, stem: `${opening}Identify all of the following three ${unlike(slot, 5)} that are true of slot ${slot}: 1) First${slot}; 2) Second${slot}${broken ? ', all of the following' : ''}; 3) Third${slot}.`, answer: broken ? '3, 1' : '1, 3' };
      if (line.includes('"Rank"')) return { ...base, stem: `${opening}Rank the following three ${unlike(slot, 5)} of slot ${slot} in order of increasing size: 1) Large${slot}; 2) Small${slot}; 3) Middle${slot}.`, answer: broken ? '2, 3' : '2, 3, 1' };
      if (line.includes('; computation;') && !line.includes('multiple choice')) {
        const n = 11 + Number(slot.replace(/\D/g, '')) * 2 + (slot.includes('b') ? 1 : 0);
        return { ...base, stem: `${opening}What is ${n} times 3 for the ${unlike(slot, 10 + more)} of slot ${slot}${broken ? ', which we know' : ''}?`, answer: broken ? '2/4' : String(3 * n), working: 'By rule.' };
      }
      if (line.includes('multiple choice')) return { ...base, stem: `${opening}Which of the following is the right name for the ${unlike(slot, 8 + more)} of slot ${slot}${broken ? ':' : '?'}`, choices: { W: `Rightname${slot}`, X: `Wrongname${slot}`, Y: `Othername${slot}`, Z: `Lastname${slot}` }, letter: 'W', whyNot: ['X: no.', 'Y: no.', 'Z: no.'] };
      return { ...base, stem: `${opening}What single word names the ${unlike(slot, 12 + more)} of slot ${slot}${padding}?`, answer: broken ? '' : `ZED${slot.toUpperCase()}` };
    }
    const fixed = user.includes('(mended)');
    const product = () => String(3 * Number(/What is (\d+) times 3/.exec(user)?.[1]));
    if (system.includes('Answer it as a strong, careful player would')) {
      const slot = slotIn(user);
      const mine = params && !params.model.startsWith('claude-') ? { wrong: script.second?.wrong, flags: script.second?.flags, slow: script.second?.slow } : { wrong: script.solverWrong, flags: script.solverFlags, slow: script.slow };
      // A question that has been mended no longer troubles a solver.
      const wrong = !fixed && (mine.wrong ?? none).has(slot);
      const problems = !fixed && (mine.flags ?? none).has(slot) ? [{ kind: 'ambiguous', note: 'Two readings.' }] : [];
      const more = { confidence: wrong ? 3 : 5, otherAnswers: [], problems, remarks: [], seconds: (mine.slow ?? none).has(slot) ? 90 : 4, difficulty: 3 };
      if (/What is \d+ times 3/.test(user)) return { answer: wrong ? '7' : product(), letter: '', ...more };
      if (user.includes('Identify all')) return { answer: wrong ? '2' : '1, 3', letter: '', ...more };
      if (user.includes('Rank the following')) return { answer: wrong ? '1, 2, 3' : '2, 3, 1', letter: '', ...more };
      const right = /^([WXYZ])\) (Rightname\S*)$/m.exec(user);
      const other = /^([WXYZ])\) (Wrongname\S*)$/m.exec(user);
      if (right) return { answer: wrong ? other![2] : right[2], letter: wrong ? other![1] : right[1], ...more };
      const also = (script.solverAlso ?? none).has(slot) ? [`ZED${slot.toUpperCase()} (as it is also written)`, 'something different'] : [];
      return { answer: wrong ? 'something else' : `ZED${slot.toUpperCase()}`, letter: '', ...more, otherAnswers: also };
    }
    // The matcher is only ever asked about an answer the checker refused. By rule it is the same answer when
    // it holds the answer line's own word, and a different one otherwise.
    if (system.includes('You help judge answers')) {
      const key = (/^ANSWER: (.+)$/m.exec(user)?.[1] ?? '').replace(/ \((ACCEPT|DO NOT ACCEPT):.*$/, '').trim();
      const said = /<player_answer>\n([\s\S]*?)\n<\/player_answer>/.exec(user)?.[1] ?? '';
      return { compare: 'By rule.', verdict: key && said.includes(key) ? 'accept' : 'reject' };
    }
    if (system.includes('doing the arithmetic in code')) {
      const slot = slotIn(user);
      const answer = (script.computeWrong ?? none).has(slot) ? '1' : product();
      return new Said(`Worked out. ${JSON.stringify({ answer, letter: '', value: Number(answer), consistent: true, problems: [], seconds: 4 })}`, [], 0, (script.noCode ?? none).has(slot) ? 0 : 1);
    }
    if (system.includes('You check facts in practice questions')) {
      const slot = slotIn(user);
      const verdict = (!fixed && script.source?.[slot]) || 'supported';
      const opening = user.includes('OPENING:') ? `\nOPENING: ${!fixed && (script.falseOpening ?? none).has(slot) ? 'false' : 'true'}` : '';
      return new Said(`An account.\nCLAIM: The claim of slot ${slot}.\nVERDICT: ${verdict}${opening}`, verdict === 'not found' ? [] : [page], 2);
    }
    if (system.includes('You are the last check')) {
      const slot = slotIn(user);
      const ruling = (fixed ? script.rulingAfter : script.ruling)?.[slot] ?? 'key right';
      const stem = /^(?:TOSS-UP|BONUS) · .+\n(.+)$/m.exec(user)?.[1] ?? '';
      const fix = { stem: ruling === 'ambiguous' && !(script.noFix ?? none).has(slot) ? stem.replace(/ of slot /, ' (mended) of slot ') : '', accept: [], reject: [] };
      return new Said(`A ruling. ${JSON.stringify({ ruling, answer: 'By rule', reason: 'By rule.', fix })}`, [page], 1);
    }
    const planned = /^Answer: Answer (\d) of slot (\S+)$/m.exec(user);
    if (system.includes('You rate how hard a question is') && user.includes('planned and not written yet')) return { score: planned && script.ideaRating ? script.ideaRating(planned[2]!, Number(planned[1])) : 3, reason: 'By rule.' };
    if (system.includes('You rate how hard a question is')) return { score: typeof script.rating === 'function' ? script.rating(slotIn(user)) : (script.rating ?? 4), reason: 'By rule.' };
    throw new Error(`The scripted pipeline does not know this step: ${system.slice(0, 60)}`);
  };
}
