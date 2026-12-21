# Session review

Find where an agent session lost time, tokens or correctness, and propose the change to its environment that stops it happening again. Fix the environment, not the one mistake.

## Input

- The current session by default, or the one the user names by id, date or path.
- Transcripts are JSONL files named after their session id under `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/`. Find the current one with `find "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects" -name "{session id}.jsonl"`, and a past one the same way with the id the user gives. If nothing matches, list the newest transcripts and ask.
- Digest it first; never read a whole transcript into context:

```
node "{plugin root}/scripts/session-digest.ts" "{transcript}"
```

- The digest lists failed calls, calls repeated with the same target, the user's own turns with the call they followed, the largest outputs, and totals per tool including images. Then look only at the calls and turns it points to, by searching the transcript for their target.
- A transcript above 256 MB is refused, and the stub of a session that moved names where it went; follow that to the real transcript.
- If the script fails (Node older than 22.18, or a transcript format it does not recognise), say so, then read the transcript in slices around the moments the user remembers.

## Candidates

Each candidate names its moment (call number or user turn) and its cost: output size as a stand-in for tokens, time, a wrong result, a user correction. Where the fix goes depends on what went wrong:

| What went wrong | Fix |
| --- | --- |
| The agent took long to find a file or fact | a pointer in a file the agent already reads |
| A mistake a tool could have caught | a check that fails: lint rule, type, test, hook or CI job |
| A judgement-call mistake the reviewer missed | a rule for the reviewer, in the project's standards or a path-scoped rule |
| Always-loaded instructions are large, or hold lines that change nothing | move them into standards or checks, or delete them |
| A call cost a lot for what it returned | a cheaper tool, a narrower call or a filter |
| Information the agent could not reach | wider read access, such as a log file or read-only access to a service |
| A fact no file can hold | the user's memory system, when there is one |

- Read the project's own check commands and CI first. A check that exists but is not wired in, or is broken, is the finding, not a new check.
- A project with no guardrail at all (no hook and no CI job running lint, types and tests) is a finding of its own.
- A mechanical mistake (a fixed pattern, a banned call, a file location) gets a check, not a sentence. Prose is only for judgement calls.
- Prefer deleting an instruction to adding one.

## Present

Rank candidates by real cost, biggest first, not by how visible they were. For each: the moment, what it cost, the fix and where it goes. Ask which ones to apply, then apply only those. A new check runs against the repository before it is allowed to block anything.

Never quote a secret or personal data from a transcript; quote the smallest fragment that shows the moment.
