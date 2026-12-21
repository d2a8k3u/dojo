# Decision record

The record is what other skills and people build on after the session, so it carries every decision with its precision intact. Write it with this template:

```
# Decision record: {subject}

{engineering | business | writing | mixed} · agreed {date}

## Outcome
Who has the problem, what changes for them, how we know: metric, target, date.

## Decisions
D1. {decision}
Why: {reason}. Evidence: {path:line | URL (date) | assumption}.
Rejected: {best alternative}, because {reason}.
Reversibility: one-way | two-way.

## Defaults applied
- {default}: {rule it follows}

## Targets
- {p95, query budget per request, data volume, monthly cost, business metric}: {number}

## Risks
- {risk}: {mitigation or kill criterion}. Pre-mortem and threat findings go here.

## Acceptance criteria
- Given {state}, when {action}, then {result}. Negative cases included.

## Open
- {unknown}: {spike | research}, blocks D{n}. Spike verdict: {pass | fail | inconclusive, with its evidence}, once a spike has run.

## Lenses skipped
- {lens}: {why it doesn't apply}
```

## Rules

- Every decision from the session appears, small ones included; settled defaults go under Defaults applied. A record that keeps only the big decisions loses the ones that bite later.
- Keep the precision exactly as agreed: numbers with units, orderings, "must not" requirements. Never soften "p95 under 200 ms" into "fast".
- Use the user's terms for product concepts, one name per thing.
- Every decision carries its evidence: `path:line`, a URL with the date it was read, or "assumption".
- No process narrative: no rounds, question numbers or agent names.
- Leave out a section only when it is empty. Open says "none" rather than disappearing, and Lenses skipped stays whenever a lens family applied.
- The record is a written artifact, so the rules of `voice.md` apply, including its Written artifacts section.
- Saving follows `saving.md` in the shared folder; the file name is `decision-record.md`.
