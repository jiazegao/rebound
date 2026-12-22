---
name: make-round
description: Make a practice round for the team with Rebound's question pipeline (scripts/gen) and carry it through its review until it is ready to play. Use this whenever the user asks for a new, weekly or next round, more practice questions or "Stage D"; wants a made round read, checked or proofread before they review it; attaches a decisions file from the review page (decisions-*.json); wants changed or rejected questions dealt with; or asks where a round stands, what it is waiting for or how to get it to the team, even if they never mention the pipeline. Not for building a practice packet from DOE's published questions, which the site does itself.
---

# Make a practice round

One command writes a round of 46 questions in National Science Bowl format and checks every one. This skill is the rest of the work: settling the cost, reading for what the checks wave through, keeping the questions secret, and taking the round through its review. Begin at the step the round has reached.

Run everything from the repository's root. `scripts/gen/README.md` explains the pipeline itself: its "Making rounds" section is worth reading before your first paid run, or when something surprises you.

## What holds throughout

**The questions stay secret until they are played.** This repository is public, and the user may want to play the round. So question text, answers and news items live in `private-data/gen/` and nowhere else: not in your replies, commit messages, code, tests or pull requests. Speak of a question by its place and id ("toss-up 9, rb-hs-000901") and in general words ("the stem leaves out a condition"). Don't name its subject matter, its answer, or an official question it resembles, which anyone can look up. Show a question only when the user asks to see it, or to the person who has reviewed it, when its wording is what you are settling.

**Paid steps need a yes and a limit.** A round has $10 of its own: about $8.50 to make it, and the rest for repairs before and after its review. Ask before the first paid call, unless the user has already agreed to this round and its limit. At the limit, stop and say what is left to do. Raising it is their choice.

**A person signs off.** You may have a question repaired or replaced before the reviewer sees it. You never approve one, and never touch what they have approved.

**Going public is a separate yes.** Merging, pushing this repository, opening a pull request and deploying are no part of making a round.

The API key is in an environment variable. Nothing here needs you to see it, print it or ask for it.

## 1. See where things stand

```bash
npm run gen:status
```

This is free, and prints no question. It says whether a round can be made now, and what each run waits for.

| It says | What to do |
|---|---|
| STOP, Second solver | Ask the user to load the model it names on their computer. Don't put another in its place: it is there because it is not a Claude model, and this one was measured. |
| STOP, Lab news | `npm run gen:news` collects more for a cent or two. Name it in what you ask the user to approve. |
| STOP, Question bank is public | Push nothing to it, and tell the user at once. |
| STOP, API key | The user has to set it as an environment variable and restart the editor. It must not be pasted into the chat. |
| A run waits for its reviewer, or for `gen:revise` | Mention it. Go on with a new round if that is what they want. |
| A run is "ready to play" | Say so before you ask for money: it may be the round they need (step 6). Nothing records whether a round has been played, so ask. |

Whatever else it says is in `references/trouble.md`.

Then ask for what their message leaves open, all at once:

- **The limit.** $10 is usual, and you stop there. If they name another, add `--budget <dollars>` to your first command. The run remembers it.
- **Who will review it.** It takes about 15 minutes, and whoever does it has seen the answers and can't play. If the user wants to play, someone else has to review, and the user should not open the steps of your work, where the questions can be read. Spares the user approved for an earlier round are ones they have seen, so keep those out too (step 3).

Say how long it takes, too: about 20 minutes to make, and then your reading and repairs. If nobody is there to answer, the question is where your work ends for now.

Take the next free name (`hs-late-1`, `hs-late-2`, …). A high school late round is the default. Early rounds (`--tier early`) and middle school (`--level ms`) can be asked for but have never been made, so say that it would be a first try.

## 2. Make it

First six pairs, then the whole round. A broken step or a wrong cost then shows for $2, not $9, and the full run reuses what the first one paid for.

```bash
npx tsx scripts/gen/round.ts --name hs-late-2 --pairs 6   # about 5 minutes
npx tsx scripts/gen/round.ts --name hs-late-2             # about 15 more
```

Run them in the background, and use the time or end your turn. While one runs:

- **Start no second run**, and nothing else that calls the second solver. It answers one call at a time, and two runs starve each other until both stop.
- **Don't edit `scripts/gen/`** between the two commands. A reply is kept for the exact words that were asked, so a changed prompt is asked, and paid for, again.

After the six pairs, look at the last lines (slots filled, cents a question, ratings) and read `private-data/gen/runs/<name>/first-pairs.txt` as step 3 describes. If something is wrong with the process itself, stop there and tell the user. Single weak questions can wait for step 3.

A run that stops for any reason goes on with the same command. `references/trouble.md` lists what its messages mean.

## 3. Read it before the reviewer does

The run ends with what it made: slots filled, the ratings of toss-ups and bonuses beside DOE's, and any rule of a round that is still broken. If another session made it, `private-data/gen/rounds/<name>/summary.json` has the same. Now have it audited, and read it yourself meanwhile:

```bash
npx tsx scripts/gen/trials/blind.ts --name hs-late-2 --audit --limit 46   # free, about 10 minutes: run it in the background
npm run gen:review -- --list hs-late-2                                    # free: every question that is still to be read
```

The audit is the second solver's: it holds each question against DOE's library once more, with a wider search than the run's own, and names what it takes for repeats. The list is long, so send it to a file in your scratch folder, read it in parts, and delete it when you are done. `!` marks a doubt that a check raised, and `-` a remark that raised none. Read the remarks: most are taste, but this is where the solvers mention a real fault without calling it one.

The checks have been reliable about keys, so spend your reading on what they wave through. Read `references/reading.md` first. It has the kinds of fault that have turned up, with examples.

**Repair a fault, and leave taste to the reviewer.** A fault is something a player could fairly complain about: a missing condition, choices that don't fit the stem, an answer given away, a second answer, a sum they had last week. Put everything you want done in one file, `private-data/gen/rounds/<name>/notes-1.json`:

```json
[
  { "id": "rb-hs-000901", "do": "reject", "why": "The same sum as rb-hs-000877, a round ago." },
  { "id": "rb-hs-000902", "do": "change", "why": "Two of the choices are one idea.", "words": { "choices": { "Z": "Saturn" } } },
  { "id": "rb-hs-000903", "do": "change", "why": "Few would know the name. Make it multiple choice." }
]
```

- **`reject`** has another question take its place. It is the only cure for a question that has been asked before, by us or officially, and for an opening that leads nowhere. An approved spare from the bank costs nothing and needs no second review. Where there is none, a new question costs about 25 cents.
- **`change` with `words`** sets those parts exactly as you write them: `stem`, `answer`, `accept`, `reject`, `choices`, `answerLetter`. The rest stays. Checking it costs about 9 cents for a sum and 14 for a fact.
- **`change` without `words`** has the writer model make the change from `why`. Use it for anything larger than a phrase or a choice, and whenever the numbers change. One of the checkers is a Claude model like you, and it should not be checking its own work. The writer also explains its new version to the reviewer, which your words alone don't.

File the notes, and see what they come to:

```bash
npm run gen:review -- --notes private-data/gen/rounds/hs-late-2/notes-1.json --by "Claude"   # free: takes all of them or none
npm run gen:revise -- --name hs-late-2 --dry                                                 # free: what it will do, its price, and what is left
```

- **The spares.** The dry run names the places that change hands, with each spare's rating and who approved it. A spare may also take a place you didn't mention, where the round then keeps a rule better. If the one who approved it wants to play this round, leave it in the bank with `--without <id>,<id>`, in the dry run and in the paid one.
- **The price.** Leave about 50 cents of the limit for what the reviewer changes, since that comes out of the same ten dollars. If the notes come to more, give up the mildest first: awkward phrasing, then a loose premise, then a repeat. A change can become a rejection that a spare fills, and `{ "id": "…", "do": "keep", "why": "…" }` takes a note back. A second right answer or a missing condition is never worth leaving.

**Stop here if the user wants to decide on the repairs.** Report what you noted, what it costs and what stays wrong, and ask. The review page still has the old words, and an approval there would undo your note, so ask them to wait for the new page. Otherwise go on:

```bash
npm run gen:revise -- --name hs-late-2         # paid, from the round's own limit
```

Then read what is new. `--list` prints everything the reviewer has still to read, and a changed question has a line that begins "~ Changed". Run the audit again too: it asks only about what is new. Two rounds of repairs are usually enough. After that, tell the user what is still wrong instead of paying for a third.

## 4. Save it and report

Save whenever you stop, also when you stop to ask:

```bash
npm run gen:status        # the bank's repository has to be private still
git -C private-data/gen add -A
git -C private-data/gen commit -m "hs-late-2: ready for its review"
git -C private-data/gen push
```

`private-data/gen/` is a checkout of the user's private question repository, apart from this one. It holds every paid reply, so saving it is part of the job. If the push fails, or you are not allowed to push, say that the work is saved on this computer only.

Then report, in this order:

1. **It is ready to review**: a link to the page `gen:status` names (`private-data/gen/rounds/<name>/review.html`, or `review-2.html` when approved spares stand in the round and need no second reading), how many questions, and how long that takes (about 20 seconds each).
2. **How it came out**: toss-ups and bonuses rated beside DOE's, what the audit found, any rule still broken, what it cost and what is left of its limit for changes after the review.
3. **What you had repaired**: how many, and why, in general words.
4. **What is still wrong**, if anything, and up to three places worth a second look, by place and id, with the reason.
5. **What to send back**: the reviewer types their name at the top of the page, decides, and presses "Save decisions". The file that makes, `decisions-….json`, is attached here.

If the user may want to play the round, say once more that someone else has to review it, and that the page, the file it makes and the steps of your work all show the questions. They pass the first two on without opening them. Say too which places hold a spare they have approved, if any do.

## 5. When the decisions come back

Keep a copy of the file with the round, `decisions-1.json` and then `decisions-2.json`, and look at it before you read it in:

```bash
cp "<the attached file>" private-data/gen/rounds/hs-late-2/decisions-1.json
```

A note goes to the writer, and typed words go in as they are. So mend an obvious slip of the keyboard in your copy, and say so. If typed words give the answer away, or let in a second answer, ask before their checks are paid for. Then see what there is to do:

```bash
npm run gen:review -- --read private-data/gen/rounds/hs-late-2/decisions-1.json   # free
npm run gen:revise -- --name hs-late-2 --dry                                       # free
```

- **Words that break a house rule** are named here. Nothing is paid for them: the question comes back on the next page with the reason. Go on with the rest, and suggest better words in your report.
- **A rejected question's place** takes an approved spare, and the dry run says which and how hard it is rated. If the spare has the very fault the reviewer named, such as being just as easy, leave it in the bank with `--without <id>`. A new question is then written, for about 25 cents.
- **If it won't all fit** in what is left of the limit, say so before you start.

```bash
npm run gen:revise -- --name hs-late-2      # paid, from the round's own limit
```

Read what is new as in step 3, save, and report the next page, which holds only what they have not decided. Something they settle in the chat and not on the page ("yes, use your words") goes in as a note with `--by "<their name>"`: only what they said, and nothing of yours. Settle such things before they open the next page, or it takes one page more.

Go round until `gen:status` says "ready to play".

## 6. Ready to play

```bash
npm run gen:review -- --write hs-late-2
```

This writes the final packet, `private-data/gen/rounds/<name>/<name>-1.nsb.json`. It is free and safe to repeat, so run it before you hand over any round, an older one too. Then tell the user:

- **Upload it** under Team → Packets, and paste the label into "Source and credit". The upload replaces each question's own label with what is in that box. The label is `CREDIT.approved` in `scripts/gen/packet.ts`: give it to them in full.
- **Whoever reviewed it reads it out**, since they have seen the answers.
- **Write down what players dispute**, and bring it back. Nothing takes the results of play in yet, so look into each dispute by hand. Settle with the user what becomes of the question, and call nothing DOE published an error before a person has looked.
