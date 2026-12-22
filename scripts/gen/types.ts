/**
 * The shapes the question pipeline passes from step to step. The plan (docs/QUESTION-PIPELINE.md on the
 * research/question-writing branch) numbers the steps; scripts/gen/README.md says which are built.
 */
import type { CoreSubject, Letter, Level, Question, QuestionKind } from '../../src/core/schema';

/** How hard a round is meant to be: like DOE's rounds 1–10 (early), or like its rounds 11–17 (late). */
export type Tier = 'early' | 'late';

/** The form of a question. "Identify all" and "Rank" are short-answer questions with DOE's fixed wording. */
export type Form = 'multiple_choice' | 'short_answer' | 'identify_all' | 'rank';

/** What a question asks of a player. */
export type Skill = 'recall' | 'application' | 'computation';

/** One place in a round, as the round plan fills it (step 1). */
export interface Slot {
  /** Place in the round, e.g. "t07" (toss-up 7) or "b07". */
  id: string;
  level: Level;
  tier: Tier;
  kind: QuestionKind;
  subject: CoreSubject;
  form: Form;
  skill: Skill;
  /** Topic id from src/core/taxonomy.ts. */
  topic: string;
  /** Multiple choice: the letter the key should land on, so keys are spread over W to Z. */
  letter?: Letter;
  /** Energy: the lab news item the question is written from. */
  newsId?: string;
}

/** A proposal for a question in three short lines (step 2), screened before anything is written (step 3). */
export interface Idea {
  answer: string;
  /** The fact being tested. */
  fact: string;
  /** How the question will point at the answer. */
  cue: string;
  /** Computation: the method and the numbers. */
  method?: string;
}

/** A dated item from a national lab's news page: what an Energy question is written from (step 2). */
export interface NewsItem {
  id: string;
  /** The lab's current name, as the lab table has it. */
  lab: string;
  /** When the lab published it, "YYYY-MM-DD". */
  date: string;
  url: string;
  title: string;
  /** Two sentences on the research. */
  summary: string;
  /** The Energy topic it fits best (src/core/taxonomy.ts): the topic of a slot it is given to. */
  topic?: string;
  /** The area of science it is in: an Energy topic, or one of the areas of lab research ("energy.doe-labs.materials"). A round's Energy questions are kept varied by it. */
  area?: string;
}

/** Where a fact comes from. */
export interface SourceRef {
  title: string;
  url: string;
  /** The supporting words, as the search tool returned them from the page. */
  quote?: string;
  /** When the page was published, "YYYY-MM-DD", when it says. */
  published?: string;
  /** When the pipeline read it. */
  checked?: string;
}

/** The fields of a question a writer supplies. Ids, numbers and the answer line are added when a round is assembled. */
export type QuestionText = Pick<Question, 'kind' | 'subject' | 'format' | 'stem' | 'answer' | 'accept' | 'reject'> & Partial<Pick<Question, 'choices' | 'answerLetter' | 'notes'>>;

/** A written question on its way through the checks (steps 4 to 9). */
export interface Draft {
  question: QuestionText;
  level: Level;
  tier?: Tier;
  /** The form the round plan asked for, when there is a plan. */
  form?: Form;
  /** Multiple choice: the letter the round plan wants the key on. */
  letter?: Letter;
  /** Choices in an order that means something (earliest to latest, smallest to largest in words): never shuffled. */
  keepChoiceOrder?: boolean;
  sources?: SourceRef[];
  /** The date on which a fact that can change was true, "YYYY-MM-DD". */
  asOf?: string;
}

/** Where a question stands. */
export type Status =
  | 'draft' // written, still in the checks
  | 'rejected' // failed a check or the reviewer
  | 'spare' // passed every check, not placed in a round
  | 'placed' // in a round that awaits sign-off
  | 'approved' // signed off by a person
  | 'released' // given to a team or published
  | 'retired'; // withdrawn after release

/** The checks a question passes through, by the plan's steps: 5, 6, 7 (five of them, "solve-2" by another company's model) and 8. */
export type CheckName = 'style' | 'original' | 'solve' | 'solve-2' | 'compute' | 'source' | 'second-look' | 'difficulty';

export interface CheckResult {
  passed: boolean;
  /** When it ran (ISO date and time). */
  at: string;
  /** What ran it: "code", or a model id. */
  by: string;
  /** The hash of the question's text at the time (ledger.ts, questionHash): a check of other words does not count. */
  textHash: string;
  /** The version of the prompt, for a model's check. */
  prompt?: string;
  tokens?: { input: number; output: number };
  /** What the check found: findings, the solver's answer, the nearest library questions, the source. */
  details?: unknown;
}

/** New words for a question, as a person types them on the review page. */
export type QuestionEdit = Omit<QuestionText, 'kind' | 'subject' | 'notes'>;

export interface Review {
  /** The person who signed off. */
  by: string;
  at: string;
  /** "change": it needs other words. It is not approved until they have passed the checks and been read again (revise.ts). */
  decision: 'approved' | 'change' | 'rejected' | 'unsure';
  /** How long they looked at it. */
  seconds?: number;
  note?: string;
  /** With "change": the new words, when the person typed them. Without them the note says what is wanted. */
  edit?: QuestionEdit;
}

/** One line of the ledger: everything known about one question, from idea to play. */
export interface BankRecord {
  /** Permanent id, e.g. "rb-hs-000123". A corrected typo keeps it and raises `rev`; a changed question gets a new one. */
  id: string;
  rev: number;
  status: Status;
  level: Level;
  /** Why it was rejected or retired, and at which step. On a question that waits: why the change a person asked for did not pass. */
  ended?: { step: string; reason: string };
  slot?: Slot;
  idea?: Idea;
  question: QuestionText;
  sources: SourceRef[];
  asOf?: string;
  /** How it was written: the run, the time, the writer (a model id or a person) and the prompt version. */
  made: { run: string; at: string; by: string; prompt?: string };
  checks: Partial<Record<CheckName, CheckResult>>;
  /** The writer's own reasons, for the reviewer. No check is shown them. */
  reasons?: { why: string; whyNot: string[]; working: string; problem: string };
  /** What no check decides and the reviewer should know. */
  remarks?: string[];
  /** The question before the second look mended it, with what the checks said of it then. */
  before?: { question: QuestionText; doubts: string[]; fix: { stem: string; accept: string[]; reject: string[] }; reason: string; checks: Partial<Record<CheckName, CheckResult>> };
  /** What it said at each revision before this one, oldest first, with the review that asked for the change. */
  earlier?: Array<{ rev: number; question: QuestionText; review?: Review }>;
  /** The round it is in, from the day it is placed there, and its place: "b07" is that round's seventh bonus. */
  place?: { round: string; slot: string };
  review?: Review;
  /** Where it went: the packet or set, its place there ("r01-b07"), and when. */
  released: Array<{ packet: string; as: string; at: string }>;
  /** What play showed, once results are read back. */
  play?: { firstAnswers: number; correct: number; reports: number };
}
