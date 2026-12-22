# What to look for when you read a round

Two solvers, a calculation in code or a page found for the fact, and a second look at every doubt have already gone over each key. Don't work through all of that again. Do redo a sum in your head as you pass it: it takes a second. What follows is what the checks have let through. Every example here is invented.

Expect to find something. In the first high school late round, about one question in four was worth a repair, and none of them had a wrong key.

## The choices

**They don't fit the stem.** "Which of the following noble gases…" with Nitrogen among the choices, or a flightless bird where the question is about wings. The solvers still find the answer, so they only remark on it.

**Two are one idea.** With "speed up" and "accelerate" both on offer, neither can be right, and a player strikes out both.

**The stem points at one.** "Which of the following scientists gave the volt its name?" with Volta among the choices. If a word of the stem comes back in one choice only, ask for something else.

## The stem

**A condition is missing.** "A ray strikes a mirror at 30 degrees. What is the angle of reflection?" Measured from the mirror, or from the normal? Ask yourself what a careful player would want to know first. The setting has to say it, before the question.

**A word can be taken two ways.** "The largest desert" is the Sahara to the writer, and Antarctica to a careful player. Say "the largest hot desert".

**The setting is looser than the fact.** The page that was found supports the answer, and not always the sentence before it: "Penguins live only in Antarctica. What bird…" Check each premise against what you know, and mind the solvers' remarks here.

**It gives itself away.** The code catches an answer of several words that the stem repeats. It only warns about one word, and it can't see a relative: "What pump pumps sodium out and potassium in?" for SODIUM-POTASSIUM PUMP, or "What cools the skin when sweat evaporates?" for EVAPORATIVE COOLING.

**It is hard to follow by ear.** The writer is told what the first reviewer asked for: the setting first, then a whole question that ends the stem; one thought to a sentence; no constant a player should know. What slips through is mostly a stem that was asked to be shorter and came back clipped or odd. If you stumble when you read it aloud in your head, or both solvers trip over the same phrase, it is worth a repair.

## The answer

**It can be said in ten ways.** "Why do bridges have gaps between their sections?" with METAL EXPANDS WHEN HEATED, or "What happens to the pressure?" A moderator has to rule on every version. Ask for one named thing ("What process do the gaps allow for?", THERMAL EXPANSION), or offer the ways it can go ("Does the pressure rise, fall, or stay the same?"). In a short answer of three words or more, always check this.

**It is longer than what players will say.** With THE PROCESS OF OSMOSIS on the line, Rebound marks "osmosis" wrong. The line is the term alone, and other ways to say it go under `accept`.

**A figure answers it too.** "What happens to your weight on the Moon?" with IT FALLS, when half the room will say "a sixth". Ask for the figure, or offer the ways it can go.

**It is a number the stem gives.** "Two sides of a triangle are 5 and 5, and its perimeter is 15. How long is the third?" A player who only repeats a number is right by luck.

## The question in its round

**A toss-up nobody can do in five seconds.** Count the steps. One is right, and two quick ones are the limit. The solvers give their time, but they are fast. An expression that takes a whole sentence to read out is a bonus.

**A specialist's name with no choices**, in a toss-up. If a good student would only recognise the name, have the writer make it multiple choice. That takes about a point off its difficulty.

**The team has had it before.** The screen drops a question that tests the same fact as one of ours, but lets through one that reuses a method with new numbers. Rounds are played a week apart, so the same sum twice in a month is noticed. When you meet a sum, search the ledger for its method (`private-data/gen/bank/ledger.jsonl`).

**It has been asked officially.** The run drops these itself, and the audit looks once more. Look at each question the audit calls "same" or "reversed": `npm run gen:search -- --stem "…" --answer "…"` shows the nearest official ones for free. The same fact asked by the same cue is a repeat, and so is a sum that is one number away. A shared method is not: up to half a round's sums may have one.

**An Energy question whose opening has nothing to do with it.** It opens with a laboratory's research and then asks ordinary science. The question should grow out of the opening. Whether the opening is true has been checked. Whether it leads anywhere has not. Reject it, and the place takes another news item.

## Writing the repair

- Change as little as mends it. The new words go through every check again, and a larger change can bring a new fault.
- Say a condition in the setting, never after the question. The code refuses a stem that doesn't end by asking.
- A wrong choice should be what a student with one idea mixed up would pick.
- After a word a moderator may stumble on, keep or add a guide in square brackets: "lysosome [LYE-soh-sohm]".
- A question that stops giving its answer away gets harder by about a point, and one made multiple choice gets easier by about as much. Both can be right, and both move the round's average.

What is left is style, and the reviewer's to judge.
