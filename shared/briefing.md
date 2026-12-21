# Briefing

The plugin's agents and how to brief them. Read this before the first dispatch of a session.

A few known files, one command or one search: do it yourself, in the same turn. Anything larger goes to an agent.

| Agent | Finds | Use when |
| --- | --- | --- |
| `dojo:researcher` | facts inside: code, repository, git history, in-repo docs, local data | something depends on how the system works today |
| `dojo:scout` | facts outside: official docs, standards, competitors, pricing, market numbers, papers, prior art | something depends on the world outside the repository |
| `dojo:ideator` | options for one framed problem or seed idea under one forced constraint, with the facts inside them verified or marked | a brainstorm needs a wide pass |
| `dojo:prototyper` | an observed result from a throwaway prototype, built and run inside a given worktree or scratch folder | a spike needs a prototype |
| `dojo:probe` | whether a claim or recommendation survives an attack through one lens | a one-way door rests on it (architecture, data model, failure, operability, verification, UX, business, writing) |
| `dojo:security-probe` | how a plan can be abused or leak | the subject touches untrusted input, authorization, personal data, money, files, third parties or LLM tools |
| `dojo:performance-probe` | what a plan costs at real volume | the subject touches data volume, hot paths, fan-out, caching, paid APIs or LLM calls |

Brief every agent in plain full sentences:

```
Question: {one question, or for an ideator the framed problem or seed idea}
Context: {only what the answer needs: the subject, constraints, off-limits, paths, links}
Look at: {paths, repositories, official sites, data sources}
Done when: {what settles it}
Claim and lens: {dojo:probe only: the claim or recommendation, the lens as `{number} {name}`, the decision it supports}
Plan: {security-probe and performance-probe only: the plan or design to attack, and the decision it supports}
Constraint: {ideators only: the one constraint to push}
Folder and observe: {prototyper only: the worktree or scratch path, what to watch and print, the budget, the dependencies the approved plan allows}
```

Never put your expected answer, preferred option, favourite idea or pass threshold into a brief. An agent handed a hypothesis tends to come back confirming it.

Agent output is evidence to check, not truth. Drop any claim that has no source, and treat a claim marked unverified as an assumption. When sources conflict, show the conflict to the user as a fact, not as a decision you made.
