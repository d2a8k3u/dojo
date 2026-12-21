# Spike templates

The plan, the script and the verdict are written artifacts, so the rules of `voice.md` apply, including its Written artifacts section. Saving follows `saving.md` in the shared folder: one file `spike-{slug}.md` holds the plan, the script when there is one, and the verdict appended last.

## Plan

```
# Spike plan: {question}

Unblocks: {the decision, with its id from the record or shortlist when it has one}
Method: {research | measurement | prototype | human check}, because {why it is the cheapest method that settles the question}
Pass: {observable result}
Fail: {observable result}
Inconclusive: {results that settle nothing}
Budget: {agents and runs}; stop when {condition}
Code: {worktree at .agent-docs/worktrees/spike-{slug} on {branch} from HEAD {short sha} | scratch folder {path} | none}
Dependencies: {packages the prototype may install inside its folder | none}
Known so far: {facts with sources, or "nothing"}
```

## Human check script

```
# Asking people: {question}

Who: {role or segment}, {how many}, {how to reach them}
Ask:
1. {a neutral question about past behaviour}
Record: {what to write down for each person}
Decides: {which answers mean pass, which mean fail}
```

Ask about what people did, not what they would do: "When did you last ...?" beats "Would you ...?". No leading questions, and do not pitch the idea before asking.

## Verdict

```
# Spike verdict: {question}

Verdict: pass | fail | inconclusive
Result: {what was observed, with numbers and units}
Evidence: {a source per fact: path:line, command and output, URL with date, prototype run output, people's answers}
Against the criteria: {each criterion, met or not met}
For the decision: {what the user can decide now, or what stays open}
To settle it: {inconclusive only: what would make it conclusive}
Code: {kept at {path} on {branch} | removed | none}
```
