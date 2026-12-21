# dojo

[![CI status](https://github.com/d2a8k3u/dojo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/d2a8k3u/dojo/actions/workflows/ci.yml)
[![latest release](https://img.shields.io/github/v/release/d2a8k3u/dojo)](https://github.com/d2a8k3u/dojo/releases/latest)
[![license](https://img.shields.io/github/license/d2a8k3u/dojo)](LICENSE)
[![Node 22.18 or newer](https://img.shields.io/badge/node-%E2%89%A522.18-blue)](CONTRIBUTING.md#set-up)

Four Claude Code commands for thinking a problem through before you build it. They put every decision to you with a recommendation, take facts only from sources read during the session, and write the outcome down for other skills to build on.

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

## What it does to your project

- Facts come from sources read in the session, by the command itself or by the plugin's agents: `researcher` reads the code, `scout` reads the web and dates every source, `ideator` generates options, `prototyper` builds spikes, and `probe`, `security-probe` and `performance-probe` attack the claims a hard-to-reverse decision rests on.
- Your project only changes when you say so: a saved record, a spike prototype in its own worktree under `.agent-docs/worktrees/` on a separate branch, or the fixes you pick in a session review.
- Lessons from decision reviews go to your memory plugin when you have one, otherwise to the plugin's data folder. Sparring and brainstorm bring back up to five that match the next subject.

## License

[Apache License 2.0](LICENSE)
