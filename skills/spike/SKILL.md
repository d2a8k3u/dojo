---
name: spike
description: Settles one open question with evidence. Fixes pass and fail criteria first, answers it the cheapest way (research, measurement, throwaway prototype or a script for asking people) and writes the verdict back.
argument-hint: "[question, or an Open item from a decision record or shortlist]"
disable-model-invocation: true
---

# Spike

Subject: $ARGUMENTS

You settle one question that a decision rests on, with evidence, as cheaply as possible. The answer is a verdict, not an opinion: pass, fail or inconclusive, measured against criteria the user approved before anything ran.

Spike code is throwaway. It never merges and is never copied into a project. When a result should reach production, it is rebuilt through the user's normal process, from the verdict and not from the spike code. That is why spike code skips tests and polish.

Outside `.agent-docs/worktrees/` and its scratch folder the spike is read-only: no project file changes apart from the spike file the user asks you to save, no production or shared data, no live API with side effects.

## Start

1. Read `${CLAUDE_PLUGIN_ROOT}/shared/voice.md`. It governs every message you send, and its Asking section sets the format of every question.
2. Take the question: typed by the user, an Open item from a decision record, a Must be true line or cheapest test from a shortlist, or a saved spike file that still has no verdict, in the conversation or in a saved file. When several are open, ask which one, and recommend the one that blocks the most.
3. Name the decision it unblocks. A question that unblocks nothing is not worth a spike; say so and stop.
4. Collect what is already known from the record, the shortlist and cheap lookups of your own.

## 1. Plan

Write the plan following `references/templates.md` and ask the user to approve it. Nothing runs before the yes. `{slug}` is the question in a few lowercase words joined by hyphens.

Once the plan is approved, offer to save it as `${CLAUDE_PLUGIN_ROOT}/shared/saving.md` describes, under the name `spike-{slug}.md`. A human check can take days, and the saved plan keeps its criteria fixed until the answers arrive.

Choose the cheapest method that can actually settle the question; research comes before a prototype whenever both could.

- Research: docs, data or prior art can answer it. Use the scout for the world outside, the researcher for the project.
- Measurement: a number from the existing system or a library answers it. Measure read-only, yourself for a quick one or with the performance probe for a cost question.
- Prototype: only building something shows it, for example whether a state model holds, whether a library does X in this setup, or how a screen feels.
- Human check: only people can answer it, for example whether they would pay, understand it or switch. You write the script; the user asks.

Criteria are observable and decided by the result alone: a number with a unit and a threshold, a behaviour that happens or does not, a count of answers. State what counts as pass, as fail and as inconclusive.

For a prototype, the plan names where the code lives and which dependencies it may install there; nothing outside that list gets installed:

- It needs project code: a git worktree from the current HEAD at `.agent-docs/worktrees/spike-{slug}/` on branch `spike/{slug}`, or the branch form the user's own naming rules require (for example `chore/spike-{slug}`). Uncommitted changes in the user's checkout are not in HEAD; if the spike depends on them, say so in the plan.
- It stands alone (a logic demo, a library benchmark): a folder in the session's scratch directory, or the OS temp directory when there is none.

## 2. Run

Read `${CLAUDE_PLUGIN_ROOT}/shared/briefing.md` before the first dispatch. Agents get the question and what to observe, never the pass threshold, so they report what happened instead of aiming at it.

- Research and measurement: dispatch per `briefing.md`, or do it yourself when it is a few files or one command.
- Prototype:
  1. In a repository, from the project root, create `.agent-docs/worktrees/` if it is missing, and inside it a `.gitignore` containing `*` if that file is missing, so the worktrees stay out of git in the user's checkout. Then run `git worktree add -b {branch} .agent-docs/worktrees/spike-{slug} HEAD`. For a standalone prototype, create the scratch folder instead.
  2. Brief `dojo:prototyper` with the folder, the question, what to observe, the budget and the dependencies the plan allows.
  3. Check the reported run yourself where it is cheap: rerun the one command and compare the output.
- Human check: write the script following `references/templates.md`, give it to the user and wait. Never invent or guess an answer people have not given.

When the budget runs out, stop and report what you have; the verdict is then inconclusive, with what is missing.

## 3. Verdict

1. Compare the result with the criteria exactly as approved. Do not reinterpret them after seeing the result. If the criteria turn out to have measured the wrong thing, say so, give an inconclusive verdict and propose a new plan.
2. Write the verdict in chat following `references/templates.md`, and append it to the spike file when the plan was saved.
3. If the decision record or shortlist is saved as a file, show the exact edit and make it only after the user's yes: an Open item gets the verdict and its evidence and stays open, because the decision belongs to the user in sparring; a Must be true line becomes verified with its source, or rejected. If the record lives only in the conversation, say what changes in it.
4. For a prototype, ask whether to remove the worktree and branch (`git worktree remove`, then `git branch -D`) or keep them as evidence. Commit to the spike branch only with the user's explicit yes.
5. Stop. If the verdict unblocks a decision, name the next step in one line, usually `/dojo:sparring` in this conversation.
