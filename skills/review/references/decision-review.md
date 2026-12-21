# Decision review

Judge each decision by what was known when it was made, not only by how it turned out. A good decision with bad luck stays a good decision; a bad decision that got lucky is still a lesson.

## Input

- The decision record, saved or pasted, plus the shortlist and spike files when they exist.
- Without a record, say there is nothing to compare against and stop. Never reconstruct what was decided from memory.
- Read the sections of `{plugin root}/shared/lenses.md` the record touches, and `{plugin root}/shared/briefing.md` before the first dispatch.

## Too early

If the record's target dates have not passed, say when they do and offer an interim check of what is already measurable.

## Gather reality

- What was built against what was decided: the researcher, from git history since the record's date and from the code.
- What changed outside: the scout, only where a decision depended on it (a competitor, a vendor price, a regulation).
- Metrics and incidents: from this session through the connectors it has (error tracking, analytics, tickets), otherwise from the user.
- A number nobody can supply stays unknown. Never estimate it.
- Up to three researchers or scouts for the whole review; ask the user before going past that.

## Judge each decision

1. Any kill criterion that is met goes first, with a plain recommendation to stop.
2. For each decision in the record:
   - Outcome against its targets: as expected, better, worse, or unknown, with the source.
   - Soundness: given the evidence and assumptions the record shows, was the decision reasonable then?
   - Verdict: good decision and good outcome, good decision and bad luck, bad decision but lucky, or bad decision and bad outcome.
3. For every wrong assumption and every risk that happened, name what would have caught it in time: a lens by number and name, a question, or a spike. "Be more careful" is not an answer.

## Lessons

Draft one lesson for each bad decision and each missed risk, following `{plugin root}/shared/lessons.md`. Show them, and store only the ones the user approves.

## Output

Write the review record in chat following `references/review-record.md`. Save it to a file only when the user asks, as `{plugin root}/shared/saving.md` describes, under the name `review.md`: next to the decision record file, or in its own `.agent-docs/{slug}/` folder when the record was pasted.
