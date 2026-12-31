# dojo

![You decide, Claude brings facts and argues back: a sparring round with two questions, a default and a pre-mortem.](docs/images/banner.png)

[![CI status](https://github.com/d2a8k3u/dojo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/d2a8k3u/dojo/actions/workflows/ci.yml)
[![latest release](https://img.shields.io/github/v/release/d2a8k3u/dojo)](https://github.com/d2a8k3u/dojo/releases/latest)
[![license](https://img.shields.io/github/license/d2a8k3u/dojo)](LICENSE)
[![Node 22.18 or newer](https://img.shields.io/badge/node-%E2%89%A522.18-blue)](CONTRIBUTING.md#set-up)
[![Security: A — Skills Directory](https://www.skillsdirectory.com/api/skills/d2a8k3u-sparring/badge)](https://www.skillsdirectory.com/skills/d2a8k3u-sparring)

Before you build, the expensive mistakes are the decisions nobody asked you about and the facts nobody checked. dojo is four Claude Code commands that put each of those decisions to you with a recommendation, check facts in sources read during the session, and write the outcome down for other skills to build on.

## Install

```sh
claude plugin marketplace add d2a8k3u/claude-marketplace
claude plugin install dojo@d2a8k3u-construct
```

The lessons store and the session digest need Node 22.18 or newer. Without it the commands still run and skip those two parts.

## Use

| Command | When |
| --- | --- |
| `/dojo:brainstorm <problem or idea>` | You have a problem and no options yet, or an idea you want developed. Ends with a shortlist of 2 to 5 options, each with what must be true, its biggest risk and its cheapest test. |
| `/dojo:sparring <plan or decision>` | You have to decide. It asks in rounds, recommends an answer to every question and ends with a decision record. |
| `/dojo:spike <open question>` | A decision rests on something nobody has checked. It fixes pass and fail criteria first, then answers with research, a measurement, a throwaway prototype or a script for asking people. |
| `/dojo:review <decision record, or "this session">` | The work is done. It compares a decision with what happened and keeps the lessons, or finds where an agent session struggled and proposes fixes. |

Each command runs on its own. They hand over in one conversation or through a saved file: sparring starts from a shortlist or continues a decision record, spike takes an open item of a record or a Must be true line of a shortlist.

## What a round looks like

An example of the format, not output from a real session. You answer by number, and defaults only when you want to veto one.

```text
Q1. Invalidate on save. Should a guide's cached page be dropped every time an editor saves the guide?
Why it matters: until it is dropped, guests see the old prices.
Recommendation: yes, because saves are rare and a miss costs one render. Verified: guides/signals.py:42. One-way door.

Q2. TTL for anonymous pages. Should a cached page also expire after 5 minutes without a save?
Why it matters: a change that skips the save path then stays stale for 5 minutes at most.
Recommendation: yes, because the nightly import changes prices without saving guides. Assumption. Two-way door.

S1. The cache key includes the locale: the project already caches menus per language.
```

## How the commands fit together

```mermaid
flowchart LR
  B["/dojo:brainstorm"] -- "shortlist.md" --> S["/dojo:sparring"]
  S -- "open item" --> K["/dojo:spike"]
  K -- "verdict" --> S
  S -- "decision-record.md" --> Build["you build it"]
  Build --> R["/dojo:review"]
  R -- "lessons" --> S
  R -- "lessons" --> B
```

Lessons from a decision review come back at the start of the next brainstorm or sparring session in the same project, as questions marked "from a past review".

## Questions

### Where do the facts come from?

From sources read in the session, by the command itself or by the plugin's agents: `researcher` reads the code, `scout` reads the web and dates every source, `ideator` generates options, `prototyper` builds spikes, and `probe`, `security-probe` and `performance-probe` attack the claims a hard-to-reverse decision rests on. A fact nobody could verify is marked as an assumption.

### Does it change my project?

Only when you say so: a record you ask it to save, a spike prototype in its own worktree under `.agent-docs/worktrees/` on a separate branch, or the fixes you pick in a session review.

### How many agents does a session start?

Sparring starts up to three researchers or scouts per round, plus one probe for each finding a hard-to-reverse decision rests on. Brainstorm starts four per wide pass and three for deepening, a spike as many as its approved plan says, and a decision review up to three. Each command asks you before it goes past that.

### Where do the lessons go?

To your memory plugin when you have one, otherwise to the plugin's data folder. Sparring and brainstorm bring back up to five that match the next subject.

### What about secrets in session transcripts?

Session review reads a digest of the transcript, never the whole file. The digest redacts tokens, passwords, API keys and credentials in URLs, and clips long text.

## Update

```sh
claude plugin marketplace update d2a8k3u-construct
claude plugin update dojo@d2a8k3u-construct
```

Start a new session to load the update.

## Where it comes from

The name of Matt Pocock's [grill-me](https://github.com/mattpocock/skills/tree/main/skills/productivity/grill-me) skill gave me the idea. I only heard about it and never actually tried it, but it named a problem I kept running into: a model always finds a solution, usually the shortest path to a working prototype. The facts under it aren't always checked, and it misses my instructions in the details, often ones I forgot to mention, so it rarely ends up ready for production. dojo asks about those details before anything gets built, checks the facts in sources and writes the decisions down.

## License

[Apache License 2.0](LICENSE)
