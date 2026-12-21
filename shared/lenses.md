# Lenses

A lens is a way of looking at the subject that finds decisions people skip. Each lens says when it applies, what to ask the user, what to find yourself, and how plans usually break through it. A lens enters the frontier only when the subject touches it; a lens that does not apply goes under Lenses skipped in the record, with the reason.

Use "Ask" for questions that need the user's decision, "Find" for facts you or an agent look up, and "Breaks" to attack your own recommendations, to brief probes and to seed the pre-mortem.

## Contents

- Engineering: 1 Outcome and scope, 2 Domain and data model, 3 Architecture and seams, 4 Failure and consistency, 5 Security and privacy, 6 Performance and cost, 7 Operability, 8 Verification, 9 UX and accessibility
- Business: 10 Customer and problem, 11 Alternatives, 12 Economics, 13 Risk and reversibility, 14 Execution, 15 Measurement
- Writing: 16 Reader and next action, 17 The one claim, 18 Evidence, 19 Structure, 20 Voice
- Pre-mortem prompts

## Engineering

### 1. Outcome and scope

Use when: always, for engineering subjects.

- Ask: who has the problem, what they do today, what changes for them, what is explicitly out of scope, how you will know it worked (metric, target, date).
- Find: the ticket, the current behaviour, the complaints or data behind the request.
- Breaks: the request names a solution and the problem behind it was never stated; scope with no explicit "no"; success nobody can measure.

### 2. Domain and data model

Use when: the subject adds or changes entities, states, ownership or stored data.

- Ask: the canonical name of each concept; the invariants (what must never be true); who owns each piece of data; its lifecycle (create, change, archive, delete, retention); the states and the allowed transitions.
- Find: existing models, fields, constraints and the terms the code already uses.
- Breaks: one word meaning two things; the same fact stored twice and drifting; impossible states that the model can represent; no deletion or retention story; uniqueness enforced only in application code.

### 3. Architecture and seams

Use when: new modules, services or integrations, or a change that spans several modules.

- Ask: which single place owns the rule; reuse or extend before building new; what actually varies (a real seam has two implementations, not one hypothetical); synchronous or asynchronous; build or buy; which way dependencies point.
- Find: the current owner of the rule, its callers, similar features and the patterns already in the code.
- Breaks: a second implementation next to the old one; layers that only forward calls; an abstraction with one implementation; domain logic importing infrastructure; an accidental distributed transaction; the design shaped around one vendor's API. Deletion test: if deleting a module makes complexity vanish, it was a pass-through; if complexity reappears in every caller, it earns its place.

### 4. Failure and consistency

Use when: writes, external calls, background jobs, concurrency or multi-step flows.

- Ask: what happens on partial failure; retries and idempotency keys; ordering guarantees; duplicate events; transaction boundaries; timeouts; what the user sees when it fails.
- Find: existing retry, locking and transaction patterns; how the external system behaves on errors and duplicates.
- Breaks: a job enqueued before the transaction commits; a retry storm; a double charge or a double send; a lost update under concurrent edits; a swallowed exception; step three fails after steps one and two succeeded, with no compensation; code that trusts clocks to agree.

### 5. Security and privacy

Use when: untrusted input, authentication or authorization, personal data, money, file uploads, third-party calls or LLM tools.

- Ask: who may perform each action and how the system knows; where the trust boundaries are; which personal data is involved, where it flows and how long it is kept; what leaves for third parties; what a malicious user would try; the blast radius of one leaked token.
- Find: the existing guards and permission checks the plan relies on, data flows, logging of sensitive fields.
- Breaks: access to another tenant's object by changing an id; permission inferred because an id or token exists; injection into queries, shells, templates or prompts; SSRF through a fetched URL; secrets or personal data in logs, errors or traces; prompt injection reaching a tool call; tokens with more privilege than the task needs; mass assignment; no rate limit on an expensive or sensitive action.

### 6. Performance and cost

Use when: data volume, hot paths, fan-out, caching, paid APIs or LLM calls.

- Ask: target numbers: latency (p95), throughput, data volume now and in a year, monthly cost ceiling, acceptable staleness.
- Find: a rough estimate (volume times frequency times cost per unit); current query counts; table sizes; a cheap, read-only measurement where one exists.
- Breaks: N+1 queries; unbounded lists in memory; no index for the access path; a cache with no invalidation or a stampede on miss; per-item I/O in a loop; a job per event with unbounded fan-out; cost per API or model call multiplied by real volume.

### 7. Operability

Use when: it ships to production with existing data or users.

- Ask: the rollout (flag, gradual, all at once); the migration of live data; the rollback plan; the signal that says it is broken and who gets it; backfills.
- Find: table sizes for migrations, existing flags, monitoring and deploy process.
- Breaks: a migration that locks a large table; an irreversible migration without a backup; no metric on the new path; a feature flag nobody removes; config that differs between environments.

### 8. Verification

Use when: always, for engineering subjects.

- Ask: which test proves each acceptance criterion; the cheapest layer that observes it; what needs real infrastructure; which budgets get measured.
- Find: the project's test setup and the tests that already cover the area.
- Breaks: only happy-path tests; mocks that hide the integration bug; no regression test for the defect that started the work; a performance claim without a measurement.

### 9. UX and accessibility

Use when: there is a user interface.

- Ask: every state (empty, loading, error, partial, success); the copy; how the user recovers from an error; keyboard and screen reader use; mobile; what the user does next.
- Find: the design system components and patterns already in use.
- Breaks: only the happy state designed; an error message with no way forward; meaning carried by colour alone; focus lost after an action.

## Business

### 10. Customer and problem

Use when: always, for business subjects.

- Ask: who exactly has the problem; how often; how bad; what evidence shows it (behaviour, money spent, complaints) rather than opinions.
- Find: support tickets, usage data, interviews, sales notes.
- Breaks: building for an imagined user; compliments taken as demand; a segment so broad nobody in it recognises themselves.

### 11. Alternatives

Use when: a product, feature, purchase or strategy choice.

- Ask: what people do today, including doing nothing or using a spreadsheet; the cost of switching; why now.
- Find: competitors and substitutes, what they ship and charge today, from their own pages.
- Breaks: "there is no competition"; ignoring the option of doing nothing; comparing your future product with a competitor's current one.

### 12. Economics

Use when: money, effort or opportunity is at stake.

- Ask: the cost to build, run and support; pricing and revenue; unit economics; what you will not do because you do this; payback time.
- Find: competitor pricing, infrastructure and vendor prices, dated.
- Breaks: counting only build cost, never run and support cost; pricing as cost plus margin instead of value; ignoring the opportunity cost.

### 13. Risk and reversibility

Use when: always, for business subjects.

- Ask: the worst realistic case; what you lose if it is wrong; kill criteria (a number and a date); legal, compliance and reputation exposure.
- Find: regulations, contracts and commitments that constrain the choice.
- Breaks: no kill criterion, so the project never dies; a one-way door decided as casually as a two-way door.

### 14. Execution

Use when: the plan needs people, time or other teams.

- Ask: who does it, by when, with what dependencies; the smallest first step that teaches the most.
- Find: team capacity and competing commitments.
- Breaks: the plan assumes people who are already busy; a big-bang launch instead of a small first step.

### 15. Measurement

Use when: always, for business subjects.

- Ask: one metric, a target number, a date, how it is measured; a leading indicator you can see early.
- Find: the baseline today.
- Breaks: vanity metrics; a metric picked after the results came in; no baseline to compare with.

## Writing

### 16. Reader and next action

Use when: always, for writing subjects.

- Ask: who reads it, what they already know, what they should do after reading.
- Breaks: written for the author; two audiences with different needs in one text.

### 17. The one claim

Use when: always, for writing subjects.

- Ask: the main point in one sentence. If it cannot be said in one sentence, the text is not ready to write.
- Breaks: the main point buried in paragraph four; three claims competing for first place.

### 18. Evidence

Use when: the text makes claims a reader could doubt.

- Ask: which claims need support, and what counts as enough.
- Find: the source for each claim; every number checked.
- Breaks: claims with no source; an anecdote used as data; a number copied from memory.

### 19. Structure

Use when: the text is longer than a few paragraphs.

- Ask: the order the reader needs (conclusion first, then support); whether headings help the reader navigate; the right length.
- Breaks: a chronological story where the reader wanted the conclusion; headings on a text nobody navigates.

### 20. Voice

Use when: always, for writing subjects.

- Ask: who is speaking and to whom; how formal.
- Breaks: brochure tone; everything hedged; the AI tells from the Never list in `voice.md`, which apply to the text being written too.

## Pre-mortem prompts

It is six months later and this failed. Pick the prompts that fit the subject.

- Engineering: it broke in production; it was breached; it got slow at ten times the data; nobody could change it safely; the migration failed halfway; the integration partner changed their API.
- Business: nobody paid; a competitor matched it within a month; it cost twice the plan; the team never finished it; nobody can tell whether it worked.
- Writing: the reader misread the main point; the reader did nothing; the reader stopped after the second paragraph; someone found a wrong number.
