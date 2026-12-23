# Contributing

## Set up

Clone the repository, then in its `dev` folder:

```sh
npm ci
```

You need Node 22.18 or newer. `npm run validate` also needs the Claude Code CLI.

## Check

In `dev`:

```sh
npm run check      # type check, biome, tests
npm run validate   # claude plugin validate --strict
```

CI runs `npm run check` on Ubuntu and macOS with Node 22.18 and 24.

## Try a change

```sh
claude --plugin-dir <path to the repository>
```

Then run `/dojo:brainstorm`, `/dojo:sparring`, `/dojo:spike` or `/dojo:review` in that session.

## Where things live

- `skills/<name>/SKILL.md`: one command each, its templates in `references/`.
- `shared/`: voice, lenses, evidence rules, agent briefing, lessons and saving, read by the commands and agents that need them.
- `agents/`: the plugin's agents.
- `scripts/`: the lessons store and the session digest the commands run; their tests are in `tests/`.
- `dev/`: the npm package with the type checker and the linter. Keep the lockfile here, because Claude Code installs the packages of a lockfile in the plugin root for every user.

## Rules

- Scripts are TypeScript that Node runs directly, so only syntax Node can strip (no `enum`, `namespace` or parameter properties). Standard library only, and every change starts with a failing test.
- Skill and agent text follows `shared/voice.md`.
- An agent description starts with "Only for the dojo skills", because Claude picks agents by their description and would otherwise use them for unrelated work.

## Report a problem

Open an issue with the bug or feature template, and ask questions in [Discussions](https://github.com/d2a8k3u/dojo/discussions/categories/q-a). Report a vulnerability privately, as [SECURITY.md](SECURITY.md) describes.
