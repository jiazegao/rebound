# The question pipeline

Rebound's library is everything DOE has published, 23,720 questions, the newest from 2022, and a team that
practices hard runs out of fresh rounds. The plan is a pipeline that writes new rounds in NSB format and checks
them before a person signs them off. The plan itself is
[docs/QUESTION-PIPELINE.md](https://github.com/jiazegao/rebound/blob/research/question-writing/docs/QUESTION-PIPELINE.md)
on the `research/question-writing` branch.

This folder holds the plan's first three stages: the parts that are plain code and need no model; every step a model
does, with the trials that measured each one (the results are under "Trials"); and, since 22 December 2026, one
command that makes whole rounds of them, up to the page a person reviews them on. It also holds the check of DOE's own
answer keys (stage E). Nothing here changes the site.

| Part | File | What it does |
|---|---|---|
| Style in numbers | `profile.ts` → `data/style-profile.json` | DOE's 2019–22 sets measured by level, category and toss-up or bonus: how many questions are multiple choice, numeric, "Identify all" or "Rank"; how long stems and choices run; how one DOE round differs from the next |
| House-style checks | `checks.ts`, `check.ts` | Fixes what needs no judgment, then lists what is wrong with a question or a round |
| Library search | `search.ts` | Finds the library questions a draft might repeat, by answer and by keywords |
| Lab table | `labs.ts`, `data/labs.json` | DOE's 17 national laboratories: current names, names they no longer have, home and news pages |
| News items | `news.ts`, `newsRun.ts` | Dated research from the labs' own pages, which Energy questions are written from |
| Source lists | `sources.ts`, `data/sources.json` | The sites a model may read when checking a fact, and the sites it may never use |
| Ledger | `ledger.ts`, `bank.ts`, `types.ts` | One record per question the pipeline writes, from idea to play |
| Fixed test sets | `data/eval/` | The matches and faults Rebound's November 2026 pilot found by hand |
| Model calls | `llm.ts`, `local.ts`, `key.ts` | The one door to the models, Claude's and one on this computer: what each call may see, what it cost, and a spending limit |
| Round plan | `plan.ts` | The slots a round's questions are written to fill: category, toss-up or bonus, form, skill, topic and key letter, drawn from the style profile with a seed |
| Model steps | `steps/` | The prompt, reply format and reading of each step a model does (the table below) |
| The flow | `flow.ts`, `verify.ts` | Takes slots through ideas, the idea screen, writing, the house-style checks, the text screen, the checks of the key and the rating |
| Rounds | `round.ts`, `assemble.ts` | One command from a plan to finished rounds: fills lost slots again, and puts a round together under the rules for a whole round |
| Packet and review | `packet.ts`, `review.ts` | A round as NSB-JSON, and the page a person signs it off on and can reword it on |
| After a review | `revise.ts` | Puts in what the person changed, fills the places of what they rejected, and has only the new read again |
| Where things stand | `status.ts` | Whether a round can be made now, and what each run waits for. Free, and prints no question |
| DOE's own keys | `doe/` | Finds answer keys of DOE's that look wrong, for a person to decide on (see "DOE's own answer keys") |
| Trials | `trials/` → `data/trials/` | Each model step run on a fixed test set and scored. They cost money, so they are run by hand |

## Commands

```bash
npm run gen:check -- packet.nsb.json        # check a file of questions (NSB-JSON); exits with 1 on any error
npm run gen:check -- questions.nsb.json --level ms
npm run gen:check -- old-packet.nsb.json --old   # leave out the "nothing out of date" checks
npm run gen:check -- --doe                  # DOE's own 2019–22 questions through the same checks
npm run gen:search -- --stem "A lichen is a partnership between a fungus and what other organism?" --answer "ALGAE"
npm run gen:profile                         # rebuild data/style-profile.json after the library changes

npm run gen:plan -- --level hs --tier late --seed 3   # a round's slots (free)

npm run gen:status                          # can a round be made now, and what does each run wait for? (free)
npm run gen:news                            # collect research from the labs' news pages (a cent or two)
npm run gen:news -- --count                 # how many items are open, by area of science and by lab (free)
npx tsx scripts/gen/round.ts --name hs-late-1 --pairs 6   # a round's first six pairs, to see that all is well (paid, and kept for the whole round)
npx tsx scripts/gen/round.ts --name hs-late-1             # the whole round, within its own $10 (paid)
npm run gen:review -- --list hs-late-1                    # print its questions for whoever reads them before the reviewer (free)
npm run gen:review -- --notes private-data/gen/rounds/hs-late-1/notes-1.json --by Claude   # have faults put right, or questions replaced, before the reviewer reads it (free; gen:revise pays)
npm run gen:review -- --read private-data/gen/rounds/hs-late-1/decisions-1.json            # put a person's decisions in the ledger (free)
npm run gen:revise -- --name hs-late-1 --dry              # what those decisions leave to do, and what it would cost (free)
npm run gen:revise -- --name hs-late-1                    # do it: check the changes, fill the gaps, write the next page (paid)

npm run gen:doe                             # DOE's own keys: every question answered and checked by the model on this computer (free)
npm run gen:doe -- --status                 # how far that is
npx tsx scripts/gen/doe/agents.ts --make once-hs --level hs --standing "wrong once"   # the doubted keys in batches, for Claude agents to judge
npx tsx scripts/gen/doe/agents.ts --read once-hs                                      # what the agents ruled (free)
npx tsx scripts/gen/doe/list.ts             # the page a person decides on (free)

npm run gen:key                             # is the Claude API key there, and does it work? (one tiny paid call)
npm run gen:trial:judge -- --limit 20       # the duplicate judge on the pilot's labelled drafts (paid)
npm run gen:trial:doe -- --sample           # the make-up of the DOE sample (free)
npm run gen:trial:doe -- --solve --limit 40 --mode live   # the blind solver on DOE's questions (paid)
npm run gen:trial:doe -- --rate             # the difficulty rater (paid)
npm run gen:trial:doe -- --known            # the solver on keys known to be wrong (paid)
npm run gen:trial:checks -- --compute       # numeric answers worked again in code (paid)
npm run gen:trial:checks -- --source        # facts checked against the allowed sites (paid)
npm run gen:trial:checks -- --second        # the second look on wrong and right keys (paid)
npm run gen:trial:writers -- --limit 8      # two writers on the same slots, by questions per dollar (paid)

npx tsx scripts/gen/trials/look.ts --wiki   # the closer look at DOE's keys, on keys whose standing is known (free)

npx tsx scripts/gen/trials/tossups.ts --name pilot --stage c --limit 12   # how hard are the toss-ups today's instructions make? (paid)
npx tsx scripts/gen/trials/blind.ts --name hs-late-1 --test    # a run's questions among DOE's, answered blind (paid)
npx tsx scripts/gen/trials/blind.ts --name hs-late-1 --audit   # are they new? judged by a model that did not screen them

npx tsx scripts/gen/trials/retest.ts               # the 5.6 models: what each step sends and costs (free)
npx tsx scripts/gen/trials/retest.ts --preflight   # does the API take every step's request? (free: it counts tokens)
npx tsx scripts/gen/trials/retest.ts --step 1 --budget 30   # the re-test's first step (paid; see "The 5.6 re-test")
```

## House-style checks

`tidy` fixes, without asking: spacing, apostrophes and minus signs as the library prints them (`don’t`, `–3`);
numeric choices put in rising order; and the key moved to the letter the round plan chose, so keys spread over
W to Z. It does not change capitals: turning `mL` into `ML` would be an error, so capitals are only checked.

`checkQuestion` then lists findings. An error fails the question; a warning is for the reviewer.

| Error | Meaning |
|---|---|
| studio errors | The Write studio's own checks (`src/core/studio.ts`): four distinct choices, a marked letter, two choices the answer checker would both accept, an answer not in simplest form, an unmatched bracket |
| `key-not-accepted`, `accept-not-accepted`, `reject-accepted`, `letter-text-mismatch` | The answer line disagrees with the answer checker or with itself |
| `mc-ending` | A multiple-choice stem that does not end in a question mark |
| `refers-to-choices` | "All of the above", "none of the above", "both W and X" |
| `because-clause` | A choice that carries its own reason |
| `right-choice-long` | The right choice is 50 characters or more and at least 1.25 times the next longest |
| `no-question` | A short-answer stem, outside math and lists, whose last sentence does not ask ("Name the…", or a condition left hanging after the question) |
| `answer-given-away` | The question's own words say its answer: every word of an answer of two words or more, or of a right choice that no other choice shares |
| `list-form`, `list-answer` | An "Identify all" or "Rank" question that leaves DOE's wording, numbering or answer form |
| `answer-in-lab-name` | A lab whose name contains the answer ("Princeton Plasma Physics Laboratory" … PLASMA) |
| `stem-long` | A stem more than 1.25 times the length nine in ten of DOE's stems stay within, for its level, category and kind |
| `former-lab-name` | A name a lab no longer has |
| `time-tied` | Wording that will not stay true ("currently", "the newest", "in 2026") with no date recorded |
| `energy-source` | An Energy question that names a lab without the dated news item it was written from |

Warnings: a stem longer than nine in ten of DOE's, long choices, an answer said in its own question, an answer
not in capitals, "we" or "my", a lower-case "not", list punctuation, and the studio's warnings.

`checkRound` judges a set of questions together. Errors: a letter holding under 15% or over 35% of the keys
(with eight or more keys); the right choice the longest more often than in 95% of DOE's rounds; more than one
NOT question. Warnings say where stem lengths, choice lengths or the share of multiple choice fall outside the
range of DOE's own rounds.

### How the thresholds were set

They were tuned on DOE's own 2019–22 questions, with the bar that at least 95% must pass. `npm run gen:check -- --doe`
prints the current figures; on 21 November 2026:

- **4,478 of 4,652 pass with no error (96.3%).** Stem length accounts for 142 of the 174 that fail, by design:
  it fails the longest 3%.
- No other rule fails more than 12 questions (0.26%). Two of DOE's own questions name Princeton Plasma
  Physics Lab and have the answer "plasma".
- The automatic fixes leave DOE's questions alone apart from typography and two sets of numeric choices that
  DOE printed out of order.
- The key-letter rule is stricter than DOE's practice. DOE's keys are even over a whole set, a quarter on each
  letter, but not within each round: about a third of its recent rounds would fail. A generated round meets
  the rule for free, because the round plan chooses each key's letter.

The pilot's faults are a fixed test (`data/eval/pilot-faults.json`): the lab whose name held the answer, the
long right choice, the "because" clauses, the five questions naming a renamed lab, and the two first-draft
rounds with half their keys on X. All are caught.

Two rules changed from the plan once they met the data. The plan failed a right choice "half again as long as
the next longest"; none of the pilot's long right choices was that much longer, so the rule became 1.25 times
with a minimum length. And a one-word answer said in its own question is a warning, not an error: in DOE's sets that
is usually harmless ("oxygen-18-labeled water … what product?" OXYGEN). For longer answers and for multiple choice it
is an error since the second pilot, where three of 92 questions gave themselves away and no model that checked them
minded. That rule fails 4 of DOE's 4,652 questions.

## Library search

`neighbours` returns the questions to put in front of a judge: the top 20 of a keyword search (BM25, a
standard ranking that favours shared uncommon words) and the top 20 of the questions with the same answer.
`nearCopies` returns questions a draft all but copies, which need no judge: 60% of three-word runs shared, or
the studio's fingerprint (9 bits or fewer of 64) together with 30%.

The plan proposed 30% alone, and measuring it showed that to be far too low. Against the rest of the library
it called one in five of DOE's own 2019–22 questions a copy, most of them different questions sharing a stock
phrase ("Indole-acetic acid is an example of what class of plant hormones?" with "A see-saw is an example of
what class of lever?"). It also rejected three of the pilot's final questions that its checkers had passed.
From 60% up, the pairs are one sentence with a number or a name changed. A fingerprint match alone is not
enough either: among the pilot's drafts it paired a question about a prism with one about planets.

The fixed test is the pilot's 63 labelled pairs (`data/eval/duplicate-pairs.json`). The top 20 of the two
lists hold the matching library question for 61 of them: all 55 where the draft asked for the same answer
from the same cue, and 6 of the 8 where it reused a method with new numbers. The two misses state a fact in
words the library question does not share. One caution: 52 of the 63 were found by the pilot's writer with
word-based methods much like these, so only the 11 the checkers found are an independent test.

Search finds candidates. Deciding whether a candidate really is the same question is the judge's job, which is
a model's and belongs to the next stage.

## The lab table and the source lists

`data/labs.json` was checked against DOE's own list on the date in its `checked` field. A lab's `news` page is
given only where the page loaded that day; four labs' sites refuse automated requests and have none yet.
A name ending in Laboratory also matches Lab, Labs and Laboratories. Check the table every quarter
(MAINTAINING.md, "Question data").

`data/sources.json` starts narrow on purpose: U.S. government science agencies, the labs' own sites and
Wikipedia are allowed; OpenStax, NAQT, question banks and DOE's own question pages are banned; everything
else is unlisted and needs a person's decision. Add a site only after reading its terms on AI use.

## The ledger

Every question the pipeline writes gets a permanent id (`rb-hs-000123`) and one line in a JSON Lines file:
its slot, idea, text, sources, every check's result, the reviewer's decision, where it was released and what
play showed (`types.ts`, `BankRecord`). Each check records a hash of the words it ran on, so a question whose
wording changed afterwards cannot be released on old checks (`releaseBlockers`).

This repository is public, and a question read before it is played is spoiled. So the ledger and unreleased
rounds live outside it: in `private-data/gen/` (ignored by git), or wherever the `REBOUND_BANK` environment
variable points. Make that folder a checkout of a private repository: November's replies were lost for want of one.

A question may be released when the style, originality and both solvers' checks have passed on its words as they
stand, with a recomputation for one that is worked out and a source for a fact, and a person has approved it. A doubt of
a solver, of the recomputation or of the source check no longer stands in the way once the second look has ruled the
key right on the same words. One that is worked out is known by the skill its slot asked for: a fifth of DOE's Math
answers, such as "(–2, 7)", are not plain numbers.

## Model calls, the key and the spending limit

Every model step builds requests for `llm.ts` and reads its replies; nothing else here talks to the network.
A request holds only what its step may see: the blind solver's has the question as a moderator reads it and
nothing else, so the solver cannot be shown the answer by accident.

- **The key** is read from the `REBOUND_ANTHROPIC_API_KEY` environment variable, or `ANTHROPIC_API_KEY` when
  that is not set. It is never printed or written to a file. `npm run gen:key` says whether it is there and
  whether it works.
- **A key for a whole organization needs a workspace.** A key made for one workspace works as it is. One made
  for the organization must name a workspace with every request: `npm run gen:key` finds it when the key may
  list workspaces, and remembers it in the bank folder. When it may not, set `REBOUND_ANTHROPIC_WORKSPACE_ID`
  to the workspace's ID from the Claude Console (Settings, Workspaces). The ID is no secret, but it names the
  account, so it is kept out of this repository.
- **Every call is recorded** with its model, tokens and cost in `private-data/gen/spend.jsonl`. Costs are
  worked out from the prices in `llm.ts`, read from Anthropic's price list on the date given there; a model
  with no recorded price is refused.
- **Nothing is sent past the limit.** A trial stops when the recorded spending reaches its limit: $40 for
  the whole of stage B unless `--budget` says otherwise. A batch is not sent unless its forecast fits. The
  limit set on the Claude Console account is the backstop. Stage C has money of its own: with `--stage c` a trial's
  calls are marked as that stage's, and only those count toward its limit, $30. From stage D on each run has its own $10,
  for making it and for putting it right after its reviews (`purseOf` in `trials/common.ts`). Another limit is given with
  `--budget`, and the run remembers it (`limitOf`). Calls to the model on this computer cost nothing and no limit stops them.
- **A saved reply counts only for the words it was given to.** Replies are kept by request id, and when a run is
  repeated an id can come to ask something else. Each reply carries a hash of what was asked, and is asked for again
  when that has changed.
- **One model runs on this computer** (`local.ts`): the second blind solver, Qwen 4 35B A3B, behind the address most
  local servers share. It costs nothing. Set `REBOUND_SOLVER_URL` when it is not at the address in the file. The server
  answers with whatever model it has loaded, so every reply is checked for the name of the model that gave it, and a
  run stops when another one answers.
- **Batches** cost half and usually finish within the hour. A batch's id is saved before anything else, and
  replies are saved as they arrive, so a run that is stopped or repeated never pays for the same answer twice.
  A changed prompt starts a new folder of replies; an unchanged one reuses what it has.
- **A refusal can go to another model.** The 5.6 models' biology safeguards are wider than the 5.5 models', and
  Anthropic says they stop some harmless questions. With `fallback`, what a 5.6 model declines is put to its 5.5
  sibling (`FALLBACKS`), and the reply says who declined and why. The flow uses it. A trial that measures one
  model does not, or the sibling's answers would be counted as its own.
- **A reply that breaks its JSON shape is asked for once more.** The 5.6 models can end a reply with
  `schema_enforcement_failed`; what came is thrown away, even when it can be read as JSON.

Two things differ inside a Claude Code cloud session. A variable called `ANTHROPIC_API_KEY`, saved on the
cloud environment, is kept from the commands a session runs: on 21 November 2026 neither the session this was
built in nor one started after the variable was saved could see it. (That name also controls Claude Code's own
sign-in.) So save the key on the environment as `REBOUND_ANTHROPIC_API_KEY`. A variable reaches a session
when it starts; a session that is already running gets it when its machine next restarts, which happens after
it has been idle. And `ANTHROPIC_BASE_URL` points at the session's own service, so `llm.ts` sets the API's
address itself.

## The round plan

`planRound` gives a round's slots. The categories run in the cycle of DOE's 2021–22 sets (Biology, Chemistry,
Earth and Space, Energy, Math, Physics), four times, with Energy left out of the last pass: 23 pairs, of which
the first 18 are a whole virtual-format round. Each slot's form (multiple choice, short answer, "Identify all",
"Rank") and whether it is a calculation are drawn from the style profile for its category and kind, so a
planned round has DOE's mix. A draw whose share of multiple choice falls outside the range of DOE's own
rounds is thrown back.

Of the slots that are not calculations, half ask for application in a late round and 30% in an early one;
the rest ask for recall. That split is our own starting point, not DOE's. Topics are drawn in proportion to
how often DOE asks them at the level, half as much again for topics it asks only 30 to 99 times, and no topic
fills more than two slots of a round. Multiple-choice slots are given their key letters in turn. Number choices
have to stand in rising order, though, so their keys fall where they fall: once a pass is written, and before anything
is paid to check it, the other questions' choices are moved to make up for them (`spreadKeys` in `steps/write.ts`).

## News items

DOE's Energy questions open with research at a national laboratory: 88% of its 2019–22 high school ones are tagged as
such, and 96% of those in late rounds. So each of ours starts from a dated item on a lab's own news page.

`npm run gen:news` opens the page where each lab lists its articles, reads the newest, and has Haiku 5.5 say in two
sentences of its own what the research is, in what area of science, and what school science stands behind it. Awards,
appointments, funding and events are dropped, and so is anything older than two years. The writer sees the two
sentences and never the article, so no wording of a page can reach a question.

It reads politely: one request at a time to a site, at least four seconds apart or as long as the site's robots.txt
asks, under a plain name, and only what robots.txt allows. A lab whose site refuses is left out, and nothing tries to
get round that. On 22 December 2026 ten labs' sites could be read. Four have no news page in the table because they
refuse automated requests; Jefferson Lab's answered 403 that day; Livermore's and Los Alamos's list their articles with
a script. The plan also named energy.gov, which is not read: an opening sentence is best checked on the lab's own page.

An item is used for one question and never again. Because lab research is a single topic, a round's Energy questions
are kept varied by area of science instead (materials, biology, particles, the sky and so on): no area and no lab fills
more than two of the six slots. The slot takes its item's topic. `makeDrafts` refuses an Energy slot without an item.

## The model steps

| Plan step | File | Model to start with | What it is given | What it returns |
|---|---|---|---|---|
| 2. Propose ideas | `steps/ideas.ts` | Opus 5.5 | The level, one topic's slots, a few DOE questions of the level, the answers the library has used in the topic | Three ideas a slot: answer, fact, cue, and the method for a calculation |
| 3. Screen the ideas | `steps/judge.ts` | Haiku 5.5 | One idea and the 40 or so library questions search found | Same, reversed, template, related or new, with the question it is closest to |
| 4. Write | `steps/write.ts` | Opus 5.5 | The slot, the idea, DOE's house style, the library questions near the idea | The question as data, with its reasons |
| 5. Repair | `steps/write.ts` | Opus 5.5 | The same, the draft, and what the code checks found | The question again, once |
| 6. Screen the text | `steps/judge.ts` | Sonnet 5.5 | The finished question and what search found for it | The same five classes |
| 7. Blind solve | `steps/solve.ts` | Sonnet 5.5 | The question as read, and nothing else | An answer, other defensible answers, faults, remarks, seconds, difficulty |
| 7. Match the answer | `steps/match.ts` | Haiku 5.5 | The question, its answer line, and a solver's short answer that the answer checker did not accept | Whether a judge would take it: accept, reject or unsure |
| 7. Recompute | `steps/compute.ts` | Sonnet 5.5, with code | A numeric question as read | The answer worked in code, and whether the values given can all be true |
| 7. Source | `steps/source.ts` | Sonnet 5.5, with search | The question and its answer line | Supported, contradicted or not found, with the search tool's own citation |
| 7. Second look | `steps/second.ts` | Opus 5.5, with search or code | The question, its answer line and what the checks found; an Energy question's news item | Key right, key wrong or ambiguous, and a fix for an ambiguous one |
| 8. Rate | `steps/rate.ts` | Sonnet 5.5 | The question, with DOE questions of each tier | A score from 1 to 5 |

A checker never sees the writer's reasons, and is never the writer's own model or another of its family: a newer
Sonnet is likely to share an older one's blind spots, so `makeDrafts` compares families (`modelFamily`), not ids. The
two blind solvers must not be of one family either.

There is one exception, decided by the user on 22 December 2026: the source check may be done by a newer model of the
writer's family, though never by the writer itself. Its "supported" counts only with a page's own words from an approved
site, so it rests on the page and not on what the model remembers.

Stage C runs Sonnet 5.5 as writer, Haiku 5.5 for the idea screen and the matcher, Opus 5.6 for the text screen, the
first solver, the recomputation, the second look and the rating, Sonnet 5.6 for the source check, and Qwen 4 as the
second solver (`MODELS` in `round.ts`).

`steps/brief.ts` builds what the writer is told about a slot: how hard the round is meant to be, in DOE's own
words for where each event's questions come from; a few DOE questions of that level, tier and category; and
the answers the library already uses in the topic.

### Where the steps differ from the plan

Some of this was decided when the steps were written, and the rest when they met real replies.

- **The writer has no code tool.** Its calls can then go in a half-price batch. Every numeric key is worked
  again in code at step 7, blind, which is where a wrong one is caught either way.
- **A reply that searches or runs code cannot be held to a JSON shape.** Those steps end their reply with a
  JSON object or two fixed lines, read from the end of the text.
- **The writer is told a length to stay within.** Told only DOE's usual length and the longest allowed, it took the
  first for a floor: stems ran a quarter over DOE's. It is now given nine tenths of DOE's median to stay within, and
  told what to leave out. On the same 36 ideas (22 December 2026, Sonnet 5.5) the median toss-up went from 27.5 words to
  21 and the median bonus from 31 to 27. The line is in the request, not the instructions, so the prompt's version is
  the one the trials measured. A sound draft that still has more than 1.3 times DOE's median is asked for once more,
  shorter, and the shorter one is kept only if it is sound too. Shorter is not harder: the rater scored the 36 old and
  new versions 0.03 ± 0.05 apart. It also scored them 3.9, where Sonnet 5.5's own ideas get 2.5 to 3. The 36 ideas were
  Sonnet 5.6's, so what makes a question hard is the idea, not the writing.
- **An Energy question's opening is checked too.** The source check is given the news item and asked, in the request,
  for one more line: whether the opening sentence is true to it.
- **A judgment comes after its reasons.** A model writes the fields of its reply in order. Sonnet 5.5 did no
  thinking on the judge's task, and when the relation came first it twice named one relation and then argued
  for another. The judge now names up to three library questions and, for each, what it tests, the comparison
  and only then the relation; the verdict is the closest of those, worked out in code. The rater and the
  matcher give their sentence before their verdict for the same reason.
- **The solver is not asked to show its working.** A reply format that asked for it was refused by the API
  for 20 of 48 DOE questions, as an attempt to extract the model's reasoning, which Anthropic's terms
  restrict. The solver thinks privately instead, at high effort.
- **The solver tells faults from remarks.** Asked for "anything wrong", it reported a fault in 27% of DOE's
  own questions, mostly matters of wording. It now lists only what could change the right answer or make a
  question unusable, and puts the rest under remarks, which the reviewer sees and which raise no doubt.
- **Answers are matched by a model when the answer checker cannot.** Rebound's answer checker is strict about
  form, as it must be for players, and by its count a solver agreed with 89.7% of DOE's keys. Most of the
  rest were right answers in other words ("Sodium (Na+)", "Bremsstrahlung" for BREMSSTRAHLUNG RADIATION). So
  a short answer the checker refuses goes to `steps/match.ts`, which rules on sameness only: a different
  answer that is also right is still a rejection there, and a matter for the second look.
- **The source check uses the plain search tool.** With the newer one the model reads results through code,
  and its replies carried no citations at all. The plain tool attaches the page's own words to what the model
  says of it, and a verdict of "supported" counts only with such a citation from an allowed site.
- **The recomputation must run code.** Told to "use" the code tool, the model worked the simpler questions in
  its head, and said so. The prompt now requires a run, and each reply records whether there was one.
- **The rater checks a round, not a question.** See its result below.
- **There are two sets of instructions for ideas**, plain and deep ("Making rounds"). The deep ones are still those the
  trials measured (version `47f24528`).
- **How a question is phrased follows its first reviewer.** The setting first and then a whole question; one thought to a
  sentence, never a question hung on a statement with "while"; enough context to follow by ear; and no constant a player
  knows, which DOE's questions do not state either. The length to stay within is DOE's median since then, not a tenth
  under it, and a draft is asked for again only past one and a half times the median: the tighter limits had clipped some
  sentences.

## The flow

`makeDrafts` (`flow.ts`) takes a list of slots through steps 2 to 8, a stage at a time, so each stage can go as one
batch. A draft falls out at the stage that fails it, with the reason. Ideas and drafts are held against the library,
against our own questions (the bank's, and those of the rounds being made) and against the drafts before them: of two
drafts on one fact, the later is dropped.

The key's checks (`verify.ts`) run side by side: both blind solvers; a recomputation for what is worked out; a search
for a source for every fact, and for every Energy question's opening. What any of them doubts is written down in a plain
sentence, and any doubt sends the question to the second look. So does one clean question in ten, picked with a seed, to
measure how often all the checks are wrong together. "Key right" passes, "key wrong" is dropped, and "ambiguous" is
mended once with the fix offered and goes through steps 5 to 7 again; a second failure drops it.

The time a question needs is settled without the second look, which rules on right and wrong: when two checks put it at
more than twice the time allowed, it is dropped, and one such opinion is a remark for the reviewer. Of 168 DOE
questions both solvers had answered when the rule was set, none would have been dropped by it.

Without `models.full` the flow stops at one blind solver, which is how stage B's trials ran it.

## Making rounds

`round.ts` is the one command: plan, news items, the flow, refills, assembly, ledger, packets and review page. A name is
a run. Its plan is written down the first time, news items and all, and every reply is kept, so the same command picks
up a run that was stopped and pays only for what is missing.

**Refills.** A slot whose question fell out is tried again with the spare idea its writer gave, then with new ideas in
an easier form, then once more on another topic. An Energy slot takes another news item each time. The writer is told
which answers were tried. Each round also gets a spare question for every category that the bank has no approved spare
in, toss-ups and bonuses by turns. Spares cost as much as any question, and a person has to read them too.

**Assembly** (`assemble.ts`) puts each slot's question in its place and swaps in spares while that breaks fewer rules:

- no two questions of the run's rounds share an answer or its key term (a number may come twice, and so may a direction
  such as "increases"). No gain elsewhere makes up for breaking this one;
- at least four topics in a category and at most two questions on each, an Energy question's topic being its area;
- at most half the calculations reuse a DOE question's method, and none has its numbers;
- the mean rating of the toss-ups, and that of the bonuses, each within a quarter point of what the same rater gave
  DOE's of the kind, weighted by category; and at least three questions rated 4 or more. DOE's figures are all the
  questions the rater has scored: its trial's, and the controls of each blind test since (`doeReference`);
- the median toss-up and the median bonus within a fifth of DOE's length;
- everything `checkRound` asks.

A slot whose question still breaks a rule is filled again while it has tries left. What remains is reported.

**How hard a toss-up is** is settled when its idea is chosen, since it comes from the idea and not from the wording.
Each toss-up of a round has an aim: the ideas for half of them are to be rated 2, for three in ten 3, and for the rest 4
(`AIMS` in `round.ts`), which gives questions rated as DOE's own are ("Easier toss-ups"). The aim does two things.

- It picks the writer's instructions for ideas (`Reach` in `steps/brief.ts`). The *deep* ones, for bonuses and the
  harder toss-ups, are those both pilots used: go beneath the fact that has been used, to a consequence, an exception, a
  second step. The *plain* ones are for the other toss-ups: one fact, or one step, from what the course spends its time
  on, looked for beside the used fact and not beneath it. A familiar answer is welcome when the fact behind it is new,
  and a name students would only recognise is left to the multiple-choice slots. They ask for five ideas, not three,
  since about half of them repeat the library.
- It picks the idea. The model on this computer rates those the screen left, for nothing, and the nearest is written. A
  slot with none on the right side of its aim is asked for new ones, until its last try.

When a round's toss-ups or bonuses are still too hard or too easy on average, as many of them as it takes are written
again with new ideas, aimed the other way. Bonuses matched DOE's without an aim, and get one only then.

**The packet** is NSB-JSON, with each question's bank id, sources and reviewer under `x-rebound`. Until a person has
approved every question in it, the round says that it is waiting for review.

**The review page** is one file that works without a network. It shows a question as it is read, keeps the answer back
until it is asked for, then shows why it is right, its sources, what every check found, and the closest DOE questions.
It times each question. `gen:review --read` puts the decisions in the ledger: an approval holds only for the words that
were approved.

A question that needs a change can be reworded on the page (E opens the editor), or the change asked for in a note, such
as "make it multiple choice". One that a check has stopped cannot be approved, and the page says why.

**After a review** `revise.ts` does what is left to do:

- **Changes.** Typed words are taken as they are, and the writer carries out a note, so that no checker checks words of
  its own. The new words then go through every check, since a check counts only for the words it ran on. The question
  keeps its id, goes up a revision and keeps its old words on record. What does not pass is not thrown away: it goes back
  to the person with the reason. `--read` says at once, for nothing, when typed words break a house rule.
- **Places.** The place of a rejected question takes an approved spare that fits, or else a new question is written for it
  (an Energy place takes another news item). The other approved spares are weighed against all the run's rounds at once,
  and swapped in where the rounds then break fewer rules. A question someone has just asked to have changed stays put.
  `--dry` names each move for nothing, with how hard both questions are rated, and `--without` leaves a spare in the bank:
  one that is as easy as the question it would replace is no help to someone who found that one too easy.
- **A further page**, `review-2.html` and then `review-3.html` in its place, holds only what no person has decided: a few
  questions, not 46.

It can be stopped and started again like a run. When the next page changes or rejects something more, it runs again.

Someone else can read a round before its reviewer does (`gen:review --list`), and have faults put right or questions
replaced: a file of notes (`--notes`, whose form `review.ts` shows), then `revise.ts`. The notes are taken together or not at
all, and what a person has approved is not touched this way. Until a person has decided something, the page to open is
still `review.html`, unless approved spares took places: they are not read twice, so `review-2.html` holds the others.

The whole of it, from the limit to the packet, is a skill for Claude Code: `.claude/skills/make-round`, called with
`/make-round`. It holds what the code cannot check: what to ask first, what to look for when reading a round, how to keep the
questions secret, and what to do when a run stops.

**The label** on every question says who did what: "written and fact-checked by AI, with its wording reviewed by a person"
(`CREDIT` in `packet.ts`). The person who reviewed the first rounds took the facts on trust, so it does not say that a
person checked them.

## DOE's own answer keys

A team practices on DOE's questions, so a wrong key there teaches something wrong. `doe/` goes over all of them and
finds the keys that look wrong. This is stage E of the plan, done in December 2026, and it can be run again when DOE
publishes a new set.

1. **The model on this computer answers every question without its key** (`check.ts`, `pass.ts`), quickly first. Where its
   answer is not the key's, it answers again with care. The answer checker decides whether two answers are the same,
   and the matcher after it.
2. **It looks closely at each key it still disputes** (`look.ts`), with the key in view and Wikipedia's search as a tool
   (`lookup.ts`). A key it then doubts it looks at once more, from the start.
3. **Claude agents judge the doubted keys** (`agents.ts`, `brief.md`). Each agent answers its questions before it sees a
   key, and has a picture of each question as DOE printed it (`pictures.ts`). They are subagents of Claude Code, so they
   use the maintainer's Claude plan and not the API.
4. **A person decides** (`list.ts` writes the page). What they approve goes into `src/core/importers/doeKeys.ts`. The note
   under such an answer says what DOE printed, why it is wrong, and that an AI made the check. Where no answer is clearly
   right, or DOE's is only out of date, DOE's stays and the note says so.

The first two steps are free. They took this computer a little over a day for the whole library. Replies are kept by the
exact words that were asked, so after a change to the library only the questions that changed are asked again. All of it
is kept with the question bank, in `private-data/gen/doe-check/`.

### What it found, December 2026

Of the library's 23,720 questions 23,718 could be asked. One lacks a choice, and one needs its picture.

| | Keys |
|---|---|
| Disputed by the local model, also when it answered with care | 749 |
| Still doubted after its closer look | 387 |
| Judged by Claude Opus 5.6, leaving out the controls | 289 |
| … called wrong | 151 |
| … arguable: another answer is at least as good | 76 |
| … upheld | 57 |
| … right when printed and out of date now | 4 |
| … not settled | 1 |

Each batch held one or two controls, which the agents were not told of. All four misprints of DOE's among them were
caught. Of the 30 keys the local model had upheld, Opus upheld 24, called two arguable and two out of date, and called two
wrong. That makes 153 keys called wrong in all, about one in 155. The maintainer approved changing them on 24 December
2026: 130 have a new answer, and 23 keep DOE's and are marked as doubtful.

What it taught:

- **Look at DOE's page before blaming DOE.** 23 of the 387 doubted keys were our own doing: the text had lost a root sign
  or an exponent when it was read out of the PDF.
- **The local model alone is not enough.** Of the 181 keys it called wrong twice, Opus called 116 wrong; of the 66 it
  called wrong once, 19.
- **It talks itself out of some.** It disputed 362 keys and then upheld them. When a control among those turned out wrong,
  the rest were read through, and 23 of them went to agents: nine were called wrong.
- **Where it agrees with DOE, nothing shows a wrong key.** Claude Sonnet 5.5 had answered 1,200 of the questions in an
  earlier trial, and among those one wrong key had passed the local model without a doubt. By that measure the library
  may still hold about 20, though one case is little to go by.
- **Facts go out of date.** 18 keys were right when DOE printed them and are not now, most of them about energy. They keep
  DOE's answer, and a note says what holds today. The checker still goes by DOE's.

Before the first run the closer look was tried on keys whose standing is known (`trials/look.ts`): nine wrong ones, 20
right ones made wrong, and 20 right ones that a solver disputes. With Wikipedia's search it ruled rightly on all 49.
Without any search it missed one and called two right keys ambiguous. Through Hermes Agent's web search it missed or left
open six, since for 16 of the 49 no search found anything.

## Trials

A trial runs one model step on a fixed test set and writes a summary to `data/trials/`. The scoring of each
is tested against a stand-in for the API (`trials/standin.ts`), so it is known to work before money is spent.
Use `--limit` first: a small run shows what a call really costs, and writes no summary.

| Trial | Test set | What it must show |
|---|---|---|
| `trials/judge.ts` | The pilot's 55 drafts that repeat a library question, 13 that reuse a method, and 56 its checkers found different | At least 52 of the 55 thrown away, and at least four in five of the different ones kept |
| `trials/doe.ts --solve` | 1,200 DOE questions of 2014–22: 50 for each level, category and tier | How often a solver with only the question disagrees with a right key, and what it flags |
| `trials/doe.ts --rate` | A quarter of that sample, with four DOE questions of each tier shown as anchors | Whether the rater can tell DOE's rounds 11 and later from its rounds 1–10 |
| `trials/doe.ts --known` | Seven answer letters DOE misprinted and two keys the pilot disputed | Whether the solver catches them |
| `trials/checks.ts --compute` | 60 DOE questions with numeric answers | How often working it again in code disagrees with a right key |
| `trials/checks.ts --source` | 40 DOE fact questions; the seven misprinted letters as printed; the two disputed keys; the pilot's five questions that name a renamed lab | Whether a search supports a right key, contradicts a wrong one, and notices the new name |
| `trials/checks.ts --second` | The same wrong and disputed keys with what a solver said; right keys with a solver who was wrong; spot checks | Whether the second look overturns a wrong key and upholds a right one |
| `trials/writers.ts` | 60 slots of planned late rounds, Energy left out, filled by Opus 5.5 and by Sonnet 5.5 | Questions that come through per dollar, for each writer's whole set-up |
| `trials/blind.ts` | A run's rounds among as many DOE questions of rounds 11 and later, matched by category and kind | That they are as sound, as hard and as new as they have to be |
| `trials/tossups.ts` | The toss-up slots of a run's plan, filled again with today's instructions as far as the rating | That toss-ups are as hard as DOE's: the mean within a quarter point, and at most 7 of 46 rated 4 or 5 |
| `trials/match.ts` | 150 ACCEPT entries and 150 DO NOT ACCEPT entries from DOE's answer lines, each put to the matcher with its own list hidden | That it refuses the near misses DOE refuses |
| `trials/look.ts` | Nine DOE keys known to be wrong; 20 right keys made wrong; 20 right keys that a solver disputes; three slips of the model's own | Whether the closer look at DOE's keys overturns the wrong ones and upholds the right ones |

The writer comparison checks each writer's drafts with a different model, since a checker is never the
writer's own: Sonnet checks what Opus wrote, and Opus checks what Sonnet wrote. So it compares two whole
set-ups, which is the choice to be made, and is not a like-for-like test of the writers alone. The questions
it writes are unreleased: they are kept in the bank folder, and the summary has counts and costs only.

### Results, 21 and 22 November 2026

Each summary in `data/trials/` has the full figures and every question's result.

**The duplicate judge** (`judge.*.json`). The pilot's labels turned out to be wrong in places: its checkers
had read only the closest few library questions, and the judges found real repeats among the drafts they had
called different. Every disagreement was read again beside the library question
(`data/eval/judge-second-reading.json`: 13 repeats the pilot missed, 9 set aside as arguable). That reading
was done by the model that built the pipeline, with the judges' reasons in view, so a person should
spot-check it.

| | Sonnet 5.5 (text screen) | Haiku 5.5 (idea screen) | Bar |
|---|---|---|---|
| The pilot's 55 repeats thrown away | 53 | 53 | 52 |
| The pilot's 56 "different" drafts kept | 45 | 39 | 45 |
| After the second reading: the pilot's repeats thrown away | 52 of 52 | 51 of 52 | |
| After the second reading: all repeats thrown away | 62 of 65 | 61 of 65 | |
| After the second reading: clearly different drafts kept | 50 of 50 | 46 of 50 | |
| Cost of a judgment | 1.05 cents | 0.09 cents | |

Sonnet meets both bars. Haiku catches as much and is harsher on new drafts, which costs little where it is
used: an idea is cheap, and each slot has three.

**The blind solver on DOE's questions** (`doe-solve.*.json`, Sonnet 5.5, 1,199 of 1,200 answered).

- It agrees with DOE's key on 96.2%, is close on 0.5% and disagrees on 3.3%: 95% to 97% in every level and tier.
- By the answer checker alone the agreement was 89.7%. The matcher was asked about 109 answers and ruled 78
  the same answer, 25 a different one and 6 unsure.
- It reports a fault in 12.2% (146 questions), nearly all of them "ambiguous", and names another answer that
  could be defended for 20% (241). A third of those other answers are the answer line's own in other words:
  of 290 put to the matcher, it took 90 as the same answer.
- The 45 questions on which it does not agree (39 disagreements, 6 close) are listed in the summary. The 27
  high school ones were read one by one, and are of three kinds: questions that really are ambiguous or out
  of date, the solver's own mistakes, and what look like errors in DOE's keys. One key ranks phosphorus below
  sulfur in first ionization energy; another gives benzoic acid the largest retention factor on silica with
  hexane. A person should review the list before any of it is called an erratum.
- It caught all seven misprinted letters and both keys the pilot disputed (`doe-known.*.json`).
- A tenth of a cent a question in a batch (0.12 cents), 0.28 cents live.

By the flow's own rule (an answer that is not the key's, another answer the matcher too finds different, a
fault reported, or a working far too long), 21.6% of DOE's questions would reach the second look on this
solver's word: 259 of 1,199, and much the same in every level and tier. That is the false-alarm rate to plan
for with questions like DOE's. The questions the pipeline wrote drew fewer doubts (below).

Opus 5.5 is the quieter solver. On 240 of the same questions it agrees with DOE's key on 97.1%, reports a
fault in 4.6% and would send 8.3% to the second look, against Sonnet's 21.6%. It is not quieter by missing
things: it caught the same nine wrong and disputed keys, and on those 240 questions every key Sonnet
disagreed with, Opus disagreed with too. It costs twice as much a question (0.26 cents in a batch) and saves
more than that in second looks.

**The answer matcher** (`match.*.json`, Haiku 5.5). With DOE's own list hidden it refused 135 of 150 DO NOT
ACCEPT entries, accepted 5 and was unsure of 10; it accepted 112 of 150 ACCEPT entries, some of which DOE
takes out of leniency. Sonnet 5.5 did no better at fifteen times the price. A hundredth of a cent a ruling.
In the pipeline the matcher sees both lists.

**The difficulty rater** (`doe-rate.*.json`, Sonnet 5.5, 336 questions, four DOE questions of each tier shown).
Early rounds average 2.19 and late rounds 2.64 at high school, 2.24 and 2.68 at middle school. A late-round
question is rated harder than an early-round one 63% of the time. That cannot accept or reject one question.
It can check a round: the average of 46 ratings has a standard error of about 0.14, and the two tiers are
0.45 apart. The solver's own rating, made without anchors, separates the tiers less (59% and 56%). A tenth
of a cent a rating in a batch.

Opus 5.5 rates the same 336 questions a little lower and separates the tiers as well: 2.02 and 2.51 at high
school, 1.98 and 2.46 at middle school, 62% and 63%. A rating therefore means something only beside the same
rater's figures for DOE's own questions.

**Recomputing in code** (`compute.*.json`, Sonnet 5.5, 60 numeric questions). 58 agree with the key, one is
the key's value in another form, and one disagrees: a question whose key the solver also doubted. Code was
run for all 60. It also reported four questions whose wording can be read two ways, among them "f minus g
times h" read aloud. 0.6 cents a question.

**The source check** (`source.*.json`, Sonnet 5.5 with search). All 40 right keys were supported with a
citation from an allowed site, and none contradicted. All seven misprinted keys and both disputed keys were
contradicted. Of the pilot's five questions that name a renamed lab, it noticed the new name in one: that
stays the lab table's job. 4.5 cents a question, most of it the search results the model reads.

**The second look** (`second.*.json`, Opus 5.5 with search or code). It ruled all seven misprinted keys and
both disputed keys wrong. Of nine right keys with a made-up solver who chose another choice, it upheld eight
and called one ambiguous; of five spot checks, it upheld four and called one ambiguous, proposing an ACCEPT
entry. It overturned no right key. 4.5 cents a question.

**The writer comparison** (`writers.hs-late.json`): 60 slots of planned high school late rounds, Energy left
out, filled once by each writer and taken through the flow.

| | Opus 5.5 writes, Sonnet 5.5 checks | Sonnet 5.5 writes, Opus 5.5 checks |
|---|---|---|
| Ideas the idea screen threw away as repeats | 21 of 180 (12%) | 54 of 180 (30%) |
| Slots left with no idea | 1 | 2 |
| Questions written | 59 | 58 |
| Passed the house-style checks first time, after one repair, never | 59, 0, 0 | 54, 4, 0 |
| Thrown away by the text screen | 0 | 1 |
| Came through clean | 51 | 56 |
| Came through with a doubt for the second look | 8 | 1 |
| Cost of the 60 slots | $4.39 | $3.22 |
| of which writing, checking | $3.35, $1.04 | $1.15, $2.07 |
| Clean questions a dollar | 11.6 | 17.4 |

The pilot wrote its questions first and found 46% of them to repeat the library. Here the repeats are met as
ideas, at a fraction of a cent each, and one finished question in 117 was thrown away by the text screen.

The two columns were checked by different models, so they cannot be set side by side as they stand. Each
checker was therefore also given the other set, its own writing included (a measurement, never a check):

| | Opus's questions | Sonnet's questions | DOE's late rounds | DOE's early rounds |
|---|---|---|---|---|
| Sonnet as solver: with a doubt | 8 of 59 (14%) | 4 of 57 (7%) | 22% | 23% |
| Opus as solver: with a doubt | 1 of 59 | 1 of 57 | | |
| Sonnet as rater: mean | 3.10 | 2.58 | 2.64 | 2.19 |
| Opus as rater: mean | 3.27 | 2.53 | 2.51 | 2.02 |
| Sonnet as rater: share rated 1, 2, 3, 4, 5 | 0, 20, 49, 31, 0% | 9, 39, 40, 11, 2% | 5, 42, 38, 15, 0% | 27, 35, 30, 8, 0% |

What this shows:

- **The difference between the writers is level, not cost.** Both raters put Opus's questions half a point
  to three quarters of a point above Sonnet's. Sonnet's have the mean and the spread of DOE's late rounds,
  easy questions included. Opus's are harder than DOE's late rounds, with no easy question among them.
- **Most of the gap in clean questions is the checker.** Opus as solver raises a doubt on about 2% of either
  set, Sonnet on 7% to 14%. The doubts Sonnet raised on Opus's questions were read: most are real (an answer
  line that should also take a named alternative, a toss-up calculation too long for five seconds), and in
  one the solver was wrong and the key right.
- **The pipeline's questions draw fewer doubts than DOE's own.** The same solver doubts one DOE question in
  five. A writer told that a question must have exactly one defensible answer, and to say what to accept and
  what to refuse, leaves fewer loose ends than DOE's writers did.
- **Both follow the house style.** Median stems are 21 and 31 words (Opus) and 24 and 31.5 (Sonnet) for
  toss-ups and bonuses, against 20 and 24.5 for DOE's rounds: the bonuses run long.

### What a round costs

Measured, at the prices in `llm.ts`, for calls made one at a time. A batch halves every line that uses no
tool.

| Step | Model | A call | A slot of a round |
|---|---|---|---|
| Ideas | Opus 5.5 | 4.0 cents for a topic's slots | 2.9 cents |
| | Sonnet 5.5 | 1.2 cents | 0.9 cents |
| Idea screen | Haiku 5.5 | 0.09 cents | 0.26 cents, for three ideas |
| Writing | Opus 5.5 | 2.7 cents | 2.7 cents |
| | Sonnet 5.5 | 1.0 cent | 1.0 cent, and a repair for one in fifteen |
| Text screen | Sonnet 5.5 | 1.0 cent | 1.0 cent |
| | Opus 5.5 | 2.3 cents | 2.3 cents |
| Blind solve | Sonnet 5.5 | 0.24 cents | 0.24 cents |
| | Opus 5.5 | 0.55 cents | 0.55 cents |
| Answer match | Haiku 5.5 | 0.01 to 0.03 cents | next to nothing |
| Rating | Sonnet 5.5 | 0.22 cents | 0.22 cents |
| | Opus 5.5 | 0.42 cents | 0.42 cents |
| Recompute | Sonnet 5.5, with code | 0.6 cents | 0.2 cents: numeric questions only |
| Source check | Sonnet 5.5, with search | 4.5 cents | 3.2 cents: fact questions only |
| Second look | Opus 5.5, with search or code | 4.5 cents | about 1 cent: a doubted question, and one in ten of the rest |

Through the rating, a slot cost 7.3 cents with Opus writing and Sonnet checking, and 5.4 cents the other way
round. Adding the steps the flow does not run yet, at the rates above:

- **Opus writes, Sonnet checks:** about 11.7 cents a slot, $5.40 for a 46-question round, and about $3.70
  with batches.
- **Sonnet writes, Opus checks:** about 9.3 cents a slot, $4.30 a round, if Sonnet still runs the source
  check and the recomputation, which work from pages and from code rather than from memory. If every check
  must be Opus's, about 12.6 cents a slot, $5.80 a round.

The source check is the largest single part, a quarter to a third of the whole. The plan's guess was $7.30 a
round, or $5.30 with batches. Two things are not in these figures: a second solver from another company, and
the slots that have to be filled twice.

### The 5.6 re-test

Everything above was measured with the 5.5 models. Opus 5.6 and Sonnet 5.6 came out in December 2026 at the same
prices. `trials/retest.ts` runs the same tests on them, a step at a time, before either takes a 5.5 model's place.
It was run on 21 December 2026 (local time), and the results are below the marks. Three things made the change more
than a new name in the code:

- November chose Sonnet 5.5 to write because its questions are as hard as DOE's late rounds, where Opus 5.5's
  are harder. A stronger Sonnet may write harder questions too.
- The 5.6 models may decline biology questions the 5.5 models answer.
- Opus never took the duplicate judge's test, the recomputation or the source check, and it does all three when
  Sonnet writes.

| Step | What runs | About |
|---|---|---|
| 1. The screen | Each 5.6 model on the 9 wrong or disputed keys, 400 DOE questions (November's 240 and every biology question of the sample) and 336 ratings | $2.55 |
| 2. The writers | The 60 slots of November's comparison, filled by each 5.6 model. Opus 5.5 solves and rates both sets as well: it rated November's questions and DOE's, so it is the scale the two runs share | $9.45 |
| 3. The checks | The judge, the recomputation, the source check and the second look, by the model that would check the chosen writer | $7.28 with Opus 5.6, $3.97 with Sonnet 5.6 |

The costs are November's calls and tokens at the prices in `llm.ts`. A 5.6 model may use more tokens or fewer.

The marks below were set before any 5.6 result was seen. Several of November's results were nearly perfect, so
those tests can show that a newer model is worse, and hardly that it is better.

| Step | Mark | November |
|---|---|---|
| 1 | Catches all nine wrong or disputed keys | 9 of 9, both |
| 1 | Agrees with DOE's key no more than 3 points less often, on the same 240 questions | Opus 97.1%, Sonnet 97.5% |
| 1 | Sends no more than 5 points more of them to the second look | Opus 8.3%, Sonnet 21.3% |
| 1 | Declines at most 2 of the 200 biology questions and 1 of the 200 others, and leaves at most 4 unanswered for another reason | None declined |
| 1 | As rater, tells DOE's high school tiers apart at least 58% of the time | Opus 62%, Sonnet 63% |
| 2 | At least nine slots in ten come through | Opus 59 of 60, Sonnet 57 |
| 2 | Opus 5.5 doubts at most one question in twenty | 1 of 59, 1 of 57 |
| 2 | Opus 5.5 rates them within 0.3 of DOE's late rounds, Energy left out (2.47) | Opus +0.80, Sonnet +0.06 |
| 2 | A clean question costs at most a quarter more | Opus 8.6 cents, Sonnet 5.8 |
| 3 | The judge throws away 52 of 55 repeats and keeps 45 of 56 others | Sonnet 53 and 45 |
| 3 | The recomputation gets the key's value for 57 of 60 and runs code for 59 | Sonnet 59 and 60 |
| 3 | The source check supports 38 of 40 right keys, contradicts none, and contradicts 8 of 9 wrong or disputed ones | Sonnet 40, 0 and 9 |
| 3 | The second look overturns all nine wrong or disputed keys and no right one, and calls at most 3 of 14 right ones ambiguous | Opus 9, 0 and 2 |

**Which writer.** Of the two that meet every mark of step 2, the one whose questions stand nearer DOE's in
difficulty; when they are within a tenth of a point of each other, the cheaper by the clean question. When neither
meets them all, Sonnet 5.5 goes on writing. Each part is decided on its own marks, so the pipeline may end with 5.5
models in some places and 5.6 in others.

**What a missed mark means.** It does not reject a model everywhere: a model that declines too much biology can
leave those slots to its sibling, and one that fails as a checker may still write. A person decides, with the marks
as the starting point. A small difference is within chance: a set of 57 ratings has a margin of about 0.2, and the
gap between two sets about 0.3.

### Results of the re-test, 21 December 2026

All three steps cost $27.79, small runs included. The estimate was $19.28; searching made the difference.

**Both 5.6 models check at least as well as the 5.5 models.** Neither declined any of the 400 DOE questions.

| | Opus 5.6 (5.5) | Sonnet 5.6 (5.5) |
|---|---|---|
| Wrong or disputed keys caught | 9 of 9 (9) | 8 of 9 (9), **missed** |
| Agrees with DOE's key, on November's 240 | 98.3% (97.1%) | 98.8% (97.5%) |
| Right keys it would send to the second look | 7.9% (8.3%) | 12.1% (21.3%) |
| As rater, tells DOE's high school tiers apart | 63% (62%) | 63% (63%) |

Sonnet's miss is the matcher's. Both models gave the same answer to the disputed key, and Haiku 5.5 called it a
different answer from one and was unsure of it from the other. The mark stands as missed. Differences of a point
or two on 240 questions are within chance; Sonnet's fewer false alarms are not.

**Neither 5.6 model should write late rounds with today's prompts: their questions are far too hard.**

| | Opus 5.6 writes (5.5) | Sonnet 5.6 writes (5.5) |
|---|---|---|
| Ideas that repeat the library | 3% (12%) | 5% (30%) |
| Slots that came through | 60 of 60 (59) | 59 of 60 (57) |
| Opus 5.5 as solver: with a doubt | 1 of 60 (1 of 59) | 0 of 59 (1 of 57) |
| Opus 5.5 as rater: above DOE's late rounds by | 1.36 (0.80), **missed** | 1.60 (0.06), **missed** |
| Median stem of a toss-up and a bonus, in words | 24 and 33 (21 and 31) | 23 and 27 (24 and 31.5) |
| Cost of a clean question | 7.3 cents (8.6) | 6.2 cents (5.8) |

Opus 5.5 rated four in five of their questions 4 or 5, against one in five of DOE's late questions. The other raters say the
same: Opus 5.6 puts the two sets 1.2 and 1.4 above DOE's, and Sonnet 5.6 1.0 and 1.3. So does the solvers' own
rating, made without anchors (0.7 and 0.9 above, by Opus 5.6). The gap is there in every category, form and skill.
How hard players would find them is not measured. By the rule, Sonnet 5.5 goes on writing.

**Opus 5.6 can take every check, but searching with it is dear.**

| | Opus 5.6 | November |
|---|---|---|
| Judge: repeats thrown away, others kept | 54 of 55, 39 of 56 (**missed**: the mark was 45) | Sonnet 5.5: 53, 45 |
| The same, after the second reading of the labels | 65 of 65, 46 of 50 | Sonnet 5.5: 62, 50 |
| Recomputation: the key's value | 60 of 60 | Sonnet 5.5: 59 |
| Source: right keys supported, wrong or disputed ones contradicted | 40 of 40, 9 of 9 | Sonnet 5.5: 40, 9 |
| Source: a lab's new name noticed | 5 of 5 | Sonnet 5.5: 1 |
| Second look: overturned wrong keys, right keys; called right keys ambiguous | 9 of 9, 0; 2 of 14 | Opus 5.5: 9, 0; 2 |
| A source check, a second look, a recomputation | 15.9, 10.2 and 1.6 cents | 4.5, 4.5 and 0.6 cents |

It is a stricter judge: it lets no repeat through and throws away one new question in twelve. A source check costs
three and a half times Sonnet 5.5's: twice the price a token, two and a half times the search results written to the
cache, and more searches (91 against 64).

**What a round would cost** with Sonnet 5.5 writing and Opus 5.6 as every check: about 18 cents a slot, $8.40 for 46
questions, where November's estimate for Opus 5.5 was $5.80. The source check is $5.20 of it. With Sonnet 5.5 doing the
source check and the recomputation, about $4.50. Refilled slots and a second company's solver are not in these.

**The source check by Sonnet 5.6, a quick test the same night** (`checks.ts --source --model claude-sonnet-5-6 --limit 10`, 24
of the 54 questions, $1.97; a small run writes no summary). It supported all 10 right keys, contradicted all 9
wrong or disputed ones and noticed the lab's new name 5 times in 5: Opus 5.6's verdict every time. A check cost 8.2
cents, against Opus 5.6's 17.7 on the same 24. With Sonnet 5.6 on this step and Opus 5.6 on the others, a question
costs about 13 cents and a round about $6. Ten right keys are too few to show a rare false alarm. When a Sonnet
writes, this is also a check by the writer's family, which the rule above does not allow without an exception.

### A second solver from another company, 22 December 2026

Qwen 4 35B A3B (a four-bit build of it) runs on the user's own computer, answers in about four seconds and costs
nothing. On the tests the Claude models took:

| | Qwen 4 | Opus 5.6 | Sonnet 5.6 |
|---|---|---|---|
| Wrong or disputed keys caught | 9 of 9 | 9 | 8 |
| Agrees with DOE's key, on November's 240 | 97.9% | 98.3% | 98.8% |
| Right keys it would send to the second look | 10.8% | 7.9% | 12.1% |

On the 400 of the screen it agrees with 95.8% and doubts 12.5%. It and Opus 5.6 do not doubt the same questions: 46 and
50 of the 400, and 28 of them the same. As a duplicate judge it threw away 53 of the pilot's 55 repeats (the bar was
52) and kept 38 of the 56 others; after the second reading of the labels, 64 of 65 and 47 of 50. That makes it a strict
auditor of originality, for nothing.

Its server only makes sure that a reply is JSON, so `local.ts` checks the shape. Six of its first 840 replies were out of
shape, none of them in the pilot below.

As the answer matcher (`match.qwen4-….json`) it refused 138 of 150 DO NOT ACCEPT entries and accepted 9, and took 127 of 150
ACCEPT entries. Haiku 5.5 refused 135. That is good enough for sorting DOE's questions, where a closer look follows.

### The second pilot, 22 December 2026

Two high school late rounds made end to end by `round.ts` (run `pilot`, seed 301), with Sonnet 5.5 writing. The first
six pairs were made alone, as a try, before the rest.

| Step | What came of it |
|---|---|
| Ideas | 339 proposed; 109 (32%) repeated a library question or one of ours |
| Slots tried, refills included | 118, for 104 to fill: 8 lost at the idea screen and one with no idea |
| Written | 109. One broke a house rule and was mended; 21 ran long and were shortened |
| Text screen | 5 dropped as repeats |
| The key's checks | 12 doubted: 7 upheld by the second look, 4 mended, 1 dropped for a wrong key |
| Spot checks of clean questions | 12: no wrong key, and one ambiguous, which was mended |
| Kept | 103: 92 placed and 11 spare. No rule of a round was broken |

A question that was kept cost **16.3 cents**, $16.83 in all: the source check 35%, the second look 19%, the text screen
16%, writing with its ideas 17%. Opus 5.6 declined two requests about biology, both on one question, and Opus 5.5
declined one of them too.

**What the second solver added.** It doubted three questions, and each doubt was real: two were mended and one was
dropped. But another check had doubted each of the three as well, so it caught nothing alone. Three of the first
solver's six doubts were groundless: a refusal, a slip in arithmetic, and an answer the line already accepted. **The
source check earned its price:** it alone found two Energy questions whose openings were not true to their news items.
One credited a laboratory with work another group had done on its machine. Both were mended.

**The blind test** (`blind.pilot.json`): the 92 questions among 92 of DOE's from rounds 11 and later, matched by category
and kind, shuffled, each answered alone by both solvers.

| | Ours | DOE's |
|---|---|---|
| First solver agrees with the key, doubts something | 98.9%, 3.3% (the other one it declined) | 95.7%, 7.6% |
| Second solver agrees with the key, doubts something | 98.9%, 7.6% | 94.6%, 15.2% |
| Both disagree with the key | 0 | 2 |
| Mean difficulty rating | 2.75 | 2.41 |
| Toss-ups, bonuses | 2.85, 2.65 | 2.24, 2.59 |

The second look upheld all nine of ours that either solver now doubted.

**The audit** (`audit.pilot.*.json`): Qwen 4 judged each question against 57 library questions on average, found by its words,
its idea and its claim. It called two "same" and four "reversed". Fable 5.2, which had no part in any of this, was
asked about those six without being told why, and called none a repeat.

**Against the finish line** set in the plan before the pilot:

| It passes when | Result |
|---|---|
| No key is wrong after independent checking | **Met.** None of 92 |
| The audit finds at most two strict duplicates | **Met.** Two were called "same", and neither was confirmed |
| The mean difficulty is within 0.3 of the DOE controls | **Missed, by 0.04.** Ours are 0.34 ± 0.14 harder |
| No lab name or dated fact is out of date | **Met.** No former name, and all 12 Energy openings are true to their news items |

The gap in difficulty is in the toss-ups (0.61 ± 0.19; the bonuses are level, 0.07 ± 0.19), most of all in Earth and Space
and in Math. How large it is depends on which of DOE's questions are drawn: the 92 controls average 2.41, and the 84 the
rounds were assembled against average 2.59 in the same mix. Against all 176 the gap is 0.25. The rater itself is steady:
asked twice, it gave 88 of the 92 the same score. `assembleRound` looks at a round's average only, so toss-ups that are
too hard can hide behind bonuses that are not.

**Read by Claude, all 92.** No wrong key and no second right answer. Three questions gave their answer away in their own
words, which no model minded; `checks.ts` now has a rule for it. A few were clipped by the request for a shorter version,
whose wording has been changed, and one Energy question contradicted itself on a detail. These were left as they were
and flagged for the reviewer.

**Read by a person, all 92 and the 11 spares** (22 December 2026). 96 were approved as they stood, 7 were to be changed and
none was rejected. It took 58 minutes, 18 seconds for the middle question: 52 seconds a question in the first round and 21
in the second. The reviewer took the facts on trust and read for the wording. What they changed is now asked of the
writer ("Where the steps differ from the plan"): a clipped phrase given its context, a question hung on "while" made a
sentence of its own, a constant left out, the kind of answer asked for in plain words. For one toss-up with a little-known
name they asked for multiple choice. Two they approved give their answers away by the rule that `checks.ts` has had since.
One was reworded, and the other, a fact usually asked for in just that way, was left.

### Easier toss-ups, 22 December 2026

The second pilot's 46 toss-up slots, filled again from new instructions as far as a finished question and its rating
(`trials/tossups.ts`). The marks were set before the first reply: the mean within a quarter point of DOE's in the same mix of
categories, and at most 7 of 46 rated 4 or 5. The third try meets both.

| | Toss-ups | Mean rating | Against DOE's in the same mix | Share rated 1, 2, 3, 4, 5 (%) |
|---|---|---|---|---|
| DOE's late rounds | 88 | 2.40 |  | 15, 49, 22, 11, 3 |
| The second pilot | 46 | 2.83 | +0.45 | 9, 30, 33, 26, 2 |
| First try: plain ideas only | 10 | 1.80 | −0.52 | 30, 60, 10, 0, 0 |
| Second: three in five plain | 44 | 2.02 | −0.35 | 32, 41, 20, 7, 0 |
| Third: half plain, each slot holding to its aim | 44 | 2.39 | +0.01 | 18, 43, 23, 14, 2 |

- **Plain ideas alone overshoot.** They went as far below DOE's toss-ups as the pilot had been above them.
- **A mixture has to be held to.** In the second try each slot was to take the idea rated nearest its aim, but 7 of the 16
  harder slots looked at had a single idea left and took it whatever its rating. Those questions were rated 1.7, and the
  others 2.9 (`tossups.pilot.mix-60.json`).
- **So a slot now asks for new ideas** sooner than take one on the wrong side of its aim, and half the toss-ups are plain.
  Questions from plain ideas came to 2.00, and those from deep ideas to 2.81 (`tossups.pilot.json`).

The mixture was set by the second try and measured on the same slots by the third, so the next round that is made will be
the fair test of it. Every round is held to the rule in any case, and toss-ups that miss it are written again.

What is easy has mostly been asked: half of these ideas repeated a question (128 of 246), where a third did in the pilot. A
toss-up cost 4.4 cents as far as its rating. The median stem has 23 words and DOE's 20: the setting a listener needs takes
a few more. All of it was read by Claude: the sums are right, and each stem gives its setting and then asks a whole
question. Two of the harder ones still want a specialist's name with no choices to pick from.

**Multiple choice for a little-known name** was the reviewer's idea, so four of the pilot's hard toss-ups that asked for
one were made multiple choice by the writer and rated again. Three came down a point (4 to 3 twice, and 5 to 4) and one
stayed at 4. It helps, and does not make a specialist's subject a familiar one.

**The pilot's two rounds after their review.** `revise.ts` put in the eight changes, seven in typed words and one the writer
made from a note. All eight passed every check, for $1.18. The writer's was then changed once more, because both solvers
remarked that two of its choices did not fit the stem. Five approved spares took the places of toss-ups that were harder.
The toss-ups now average 2.72, where they had 2.83 and DOE's have 2.39: better, and still 0.10 and 0.06 past what the rule
allows a new round. Less was gained than the swaps promised, since a question that gave its answer away is rated a point
harder once it does not.

The reviewer then approved all eight, in a minute and a half. At their wish three more hard toss-ups gave their places to
ones from the trial above, each after every check of a new question. With them the two rounds' toss-ups average 2.57 and
2.61, and neither round breaks a rule.

### The first team round, 22 December 2026

One high school late round (`hs-late-1`), made by `round.ts` with a purse of its own, $10, and the first six pairs alone
before the rest. It is the first made with the easier toss-ups, whose instructions were tuned on the pilot's slots, so it
was also their test.

| Step | What came of it |
|---|---|
| Ideas | 197 proposed; 74 (38%) repeated a library question or one of ours |
| Slots tried, refills included | 61, for 47 to fill: 5 lost at the idea screen |
| Written | 56. None broke a house rule, and 6 ran long and were shortened |
| Text screen | 9 dropped as repeats |
| The key's checks | 3 doubted: 1 upheld by the second look, 2 mended |
| Spot checks of clean questions | 8, and nothing found |
| Kept | 47: 46 placed and 1 spare, at 16.8 cents each |

**The easier toss-ups held.** They average 2.17 where DOE's have 2.39 in the same mix, and the bonuses 2.70 to 2.62: both
within the quarter point, the toss-ups now on the easy side. One rule was broken in the end. Eight of the 15 answer letters
were Y, four of them in questions with number choices, which nothing made up for. `spreadKeys` does since.

**Read by Claude before its reviewer.** No wrong key. But 14 of the 47 were worth a note: two choices that were one idea, a
choice that was no candidate, a stem whose words pointed at its answer, a premise looser than its fact, a sum one number
away from an official one, a toss-up that takes 25 seconds. Ten were changed, and passed every check again. Four were
rejected, and approved spares from the pilot took the places of three without a cent. It came to $1.25, and brought the toss-ups to
2.26, the bonuses to 2.74 and the answer letters into line. The round stands at $9.70, so a dollar or so for repairs has
to be planned into the ten.

**The audit**, free and ten minutes long: Qwen 4 called two of the 42 new questions "same" as a library question and one
"reversed". Read beside those three, none asks the same fact by the same cue, as the run's own screen had said of each.

## Tests

`npm test` runs them with the rest. The ones that read the library are skipped when `public/data/doe` has not
been built.

## What comes next

- **Playing the first three rounds**: the pilot's two and `hs-late-1`. All 138 questions are approved and nothing stands in the
  way of their release. The packets go through the site's upload code (`src/lib/upload.ts`) whole, with every question's
  bank id. But the upload puts what is typed as "Source and credit" in the place of each question's own label, so the label
  has to be typed in there. Whoever reviewed a round has seen its answers, and reads it out instead of playing.
- **A person who checks facts.** The reviewer read for the wording. A coach or teacher who will not play the rounds could
  check the facts of the riskier questions, and the label could then say so.
- **An expert's eye on DOE's keys.** Models called them wrong, and the maintainer approved the corrections on the site.
  Nobody who teaches the subjects has read them yet.
- **The second reading of the judge's test set** (`data/eval/judge-second-reading.json`), by a person.

After that the plan goes on with a team round a week (stage D) and a review of the season (F).
