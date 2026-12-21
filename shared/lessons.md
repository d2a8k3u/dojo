# Lessons

A lesson is a short rule learned from a decision review: when a situation comes up, what to ask. Lessons live outside the repository, so they never bloat a file or the context; only the few that match a session come back.

`{plugin root}` and `{plugin data}` below are the paths your skill's Paths line gives.

## Where they live

- When the session has a memory system (tools that store and search memories), use it and follow its own rules. One lesson is one memory in project scope, written as "{pattern} Ask: {ask}", with the lens, subject type and source in whatever fields or keywords the tool offers. Search before storing, and strengthen a similar memory instead of adding a duplicate.
- Otherwise use the plugin's lesson store. It needs Node 22.18 or newer; if `node` fails, say so and carry on without lessons.

```
node "{plugin root}/scripts/lessons.ts" search --store "{plugin data}/lessons.jsonl" --query "{key words}" --project "{project}" --subject-type {type}
node "{plugin root}/scripts/lessons.ts" add --store "{plugin data}/lessons.jsonl" --pattern "{pattern}" --ask "{ask}" --lens "{lens}" --subject-type {type} --project "{project}" --source "{source}"
```

- The project is the name of the folder that holds `git rev-parse --path-format=absolute --git-common-dir`, which is the main repository even from a worktree, or the working folder's name outside a repository.
- Never write lessons into a Markdown file in the repository.

## Shape

- pattern: "When {situation}", at most 200 characters.
- ask: the question that would have caught it, at most 200 characters.
- lens: exactly `{number} {name}` as in `lenses.md`, for example `6 Performance and cost`. The store merges only lessons with the same lens text.
- source: the path of the saved decision record, or `chat {YYYY-MM-DD}` when it was not saved.
- Only a bad decision or a missed risk creates a lesson. Bad luck says nothing about how to decide.

## Recall

Sparring and brainstorm search once at Start, with the key words of the subject. At most five come back. Use the ones that fit as questions or defaults in the first round, marked "from a past review". Drop the ones that do not fit; never pad a round with them.

## Store

Decision review drafts its lessons, shows them, and stores only the ones the user approves.
