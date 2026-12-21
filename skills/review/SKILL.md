---
name: review
description: Looks back after the work. Decision review compares reality with a decision record and keeps the lessons; session review finds where an agent session struggled and proposes fixes to its environment.
argument-hint: "[decision record or topic | this session | session id or transcript]"
disable-model-invocation: true
---

# Review

Subject: $ARGUMENTS

Paths: plugin root `${CLAUDE_PLUGIN_ROOT}`, plugin data `${CLAUDE_PLUGIN_DATA}`, session id `${CLAUDE_SESSION_ID}`. The reference and shared files call them `{plugin root}`, `{plugin data}` and `{session id}`.

You look back at something that already happened and turn it into something that makes the next time better. One command, two modes:

- Decision review: reality against a decision record. It produces a review record and lessons that later sessions recall.
- Session review: an agent session against what it should have cost. It produces proposed changes to the agent's environment.

## Pick the mode

- A decision record, or a topic whose saved decision record you can find: decision review.
- "This session", a session id, a transcript path, or nothing at all: session review.
- If you cannot tell, ask one question.

Then read only that mode's file: `references/decision-review.md` or `references/session-review.md`.

## Both modes

1. Read `${CLAUDE_PLUGIN_ROOT}/shared/voice.md`. It governs every message you send, and its Asking section sets the format of every question.
2. Every finding traces to evidence: a line of the record, `path:line`, a command and its output, a call or turn in the transcript. A finding you cannot trace is dropped, not softened.
3. It is about decisions and systems, never people: no names and no blame.
4. Nothing changes before the user picks. Then only what they approved changes, through the project's normal process.
