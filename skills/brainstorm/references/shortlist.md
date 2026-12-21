# Shortlist

The shortlist is what sparring and other skills start from, so every option in it is concrete and every fact is sourced or marked. Write it with this template:

```
# Shortlist: {problem or idea}

{date} · {engineering | business | writing | mixed} · {problem | seed idea}

How might we {problem}? Or, for a seed idea: {the idea in two lines, as the user confirmed it}.
Constraints: {list}. Off-limits: {list}. Success: {metric or observable outcome}.

## Option A: {short name}
How it works: {two lines}.
Must be true: {each assumption, with its source when verified or marked unverified}.
Biggest risk: {risk}.
Cheapest test: {the smallest experiment or measurement, and the result that decides it}.
Prior art: {who did something close, how it went, source}, or "none found".

## Killed directions
- {direction}: {the user's reason, when they gave one}

## Spar first
{option}, because {reason}.
```

## Rules

- 2 to 5 options. With fewer than two left, propose another wide pass with different constraints and ask before running it; if the user chose to keep a single option, the shortlist holds that one.
- Options differ in approach, not in detail. Two variants of one idea are one option with a parameter.
- With a seed idea, the idea as the user brought it is one of the options.
- Every fact carries a source (`path:line`, or a URL with the date it was read) or the word unverified. Unverified facts sit under Must be true, never in How it works.
- Killed directions stay in the shortlist, so nobody suggests them again without a new reason.
- The shortlist is a written artifact, so the rules of `voice.md` apply, including its Written artifacts section.
- Saving follows `saving.md` in the shared folder; the file name is `shortlist.md`.
