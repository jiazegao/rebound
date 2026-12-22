# When a run stops or complains

Every paid reply is saved as it arrives. So after nearly any stop, the same command goes on from there and pays only for what is missing.

| Message | What it means, and what to do |
|---|---|
| `The model on this computer is not answering…` | The second solver's server is off or still loading. Ask the user to start it, check with `npm run gen:status`, and run the same command. |
| `The server at … has "X" loaded, not "Y"` | It answers with whatever is loaded. Ask the user to load the model it names. Its answers may not be mixed with another's. |
| `The $10.00 limit was reached…`, or `… is expected to cost about $…, but only $… is left` | Stop, and tell the user what is done and what is missing. If they allow more, the same command with `--budget <new total>` goes on. The figure is the run's whole limit, not the extra money. |
| `N of M calls failed at the "…" stage` | The API was busy or the connection dropped. Run the same command. If it fails again at the same stage, read the reason in brackets and tell the user. |
| `No Claude API key…` | The variable reaches only programs started after it was set. The user sets it and restarts the editor. |
| `The run "…" is finished…` | It has been made. Don't use `--repeat`: if the code has changed since, that changes the questions and costs money. Use the next name for a new round. |
| `The run "…" was planned as…` | The same name was used with other settings. Leave the extra flags out, or take another name. |
| `No unused news item fits the Energy slot…` | `npm run gen:news`, once the user has agreed to its cent or two. Then run the same command. |
| `Its remote is not on GitHub: check by hand that it is private` | `git -C private-data/gen remote -v` shows where the bank is pushed to. A folder on this computer is private and no backup. For another site, ask the user. |
| `Nobody's decisions on "…" have been read in yet` | There is nothing to revise. Read the decisions file in first. |
| `Not used: rb-hs-…, because its words have changed since` | The person decided on an older page. The question has other words now and is on the newer page: ask them to look at it there. |
| `Nothing was noted, because of: …` | Something in your notes file can't be used, and it says what. Mend the file and file it again. If it says someone has approved a question, it is theirs: tell the user what you found and let them decide. |

**A rule of the round is still broken at the end.** It is a finding, not a failure. Say which one and by how much. For toss-ups or bonuses that are too hard or too easy on average, the run has already tried new questions, and rejecting the worst one or two in your notes is the way to go further, within the limit. Answer letters that bunch on one letter are cheap to mend: in a question you are changing anyway, put the right choice elsewhere (number choices stay in rising order). Stems that run a little long matter less than questions that read well.

**Places are empty at the end.** `npm run gen:revise` fills them, from the approved spares in the bank where one fits and with new questions where none does.

**A run seems stuck.** The slow stretches are the second solver's: rating ideas, and solving. Look at the newest file under `private-data/gen/runs/<name>/`. If it has grown in the last few minutes, it is working. Don't poll it: you are told when a background command ends.

**The numbers look wrong.** `private-data/gen/rounds/<name>/summary.json` has every stage's calls and cost, what fell out where, and how often the solvers doubted a question. The first rounds cost 16 to 19 cents for a question that was kept, about a third of it the search for sources. Far more than that means something changed: find out what before you go on.
