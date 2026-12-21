import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addLesson,
  type Lesson,
  type LessonInput,
  parseLessonInput,
  parseStore,
  searchLessons,
} from "../scripts/lessons-core.ts";

const valid = {
  pattern: "When a job is enqueued inside a transaction",
  ask: "Does the job run before the transaction commits?",
  lens: "4 Failure and consistency",
  subjectType: "engineering",
  project: "touch-stay-back-end",
  source: ".agent-docs/guide-cache/review.md",
  date: "2026-12-21",
};

test("parseLessonInput accepts a complete lesson and rejects each invalid field", () => {
  const cases: { name: string; raw: Record<string, string | undefined>; error?: RegExp }[] = [
    { name: "complete", raw: valid },
    { name: "pattern at the limit", raw: { ...valid, pattern: "p".repeat(200) } },
    {
      name: "pattern past the limit",
      raw: { ...valid, pattern: "p".repeat(201) },
      error: /pattern/,
    },
    { name: "ask past the limit", raw: { ...valid, ask: "a".repeat(201) }, error: /ask/ },
    { name: "missing ask", raw: { ...valid, ask: undefined }, error: /ask/ },
    { name: "blank lens", raw: { ...valid, lens: "   " }, error: /lens/ },
    { name: "unknown subject type", raw: { ...valid, subjectType: "sales" }, error: /subjectType/ },
    { name: "date not ISO", raw: { ...valid, date: "21.12.2026" }, error: /date/ },
    { name: "date not a calendar day", raw: { ...valid, date: "2026-02-31" }, error: /date/ },
  ];
  for (const { name, raw, error } of cases) {
    const parsed = parseLessonInput(raw);
    if (error) {
      assert.equal(parsed.ok, false, name);
      assert.match(parsed.ok ? "" : parsed.error, error, name);
    } else {
      assert.deepEqual(parsed, { ok: true, value: raw as LessonInput }, name);
    }
  }
});

test("parseLessonInput trims surrounding whitespace before checking the limit", () => {
  const parsed = parseLessonInput({ ...valid, pattern: `  ${"p".repeat(200)}  ` });
  assert.deepEqual(parsed, { ok: true, value: { ...valid, pattern: "p".repeat(200) } });
});

const stored: Lesson = {
  pattern: "When alpha bravo charlie delta",
  ask: "Original question?",
  lens: "4 Failure and consistency",
  subjectType: "engineering",
  project: "shop",
  source: "old/review.md",
  date: "2026-01-10",
  count: 1,
};

function input(overrides: Partial<LessonInput>): LessonInput {
  return {
    pattern: stored.pattern,
    ask: "New question?",
    lens: stored.lens,
    subjectType: stored.subjectType,
    project: stored.project,
    source: "new/review.md",
    date: "2026-03-01",
    ...overrides,
  };
}

test("addLesson merges a near-identical pattern in the same project and lens", () => {
  const cases: { name: string; next: LessonInput; merged: boolean }[] = [
    {
      name: "similarity exactly 0.8, case and punctuation ignored",
      next: input({ pattern: "when ALPHA, bravo charlie delta echo." }),
      merged: true,
    },
    {
      name: "similarity 0.75, the leading stop word does not count",
      next: input({ pattern: "When alpha bravo charlie" }),
      merged: false,
    },
    { name: "different lens", next: input({ lens: "5 Security and privacy" }), merged: false },
    { name: "different project", next: input({ project: "blog" }), merged: false },
  ];
  const sameLensOther: Lesson = { ...stored, pattern: "When zulu yankee xray", count: 7 };
  for (const { name, next, merged } of cases) {
    const result = addLesson([sameLensOther, stored], next);
    const expected = merged
      ? { ...stored, count: 2, date: "2026-03-01", source: "new/review.md" }
      : { ...next, count: 1 };
    assert.equal(result.merged, merged, name);
    assert.deepEqual(result.stored, expected, name);
    assert.deepEqual(
      result.lessons,
      merged ? [sameLensOther, expected] : [sameLensOther, stored, expected],
      name,
    );
  }
});

function lesson(id: string, pattern: string, overrides: Partial<Lesson>): Lesson {
  return {
    pattern,
    ask: `Question ${id}?`,
    lens: "3 Architecture and seams",
    subjectType: "business",
    project: "blog",
    source: `${id}/review.md`,
    date: "2026-01-01",
    count: 1,
    ...overrides,
  };
}

test("searchLessons ranks matches by relevance, project, subject type, count, date and keeps five", () => {
  const lessons = [
    lesson("E", "When the cache is cold", { count: 3 }),
    lesson("G", "When nobody reads the docs", {}),
    lesson("D", "When cache invalidation spans services", { count: 9 }),
    lesson("C", "When cache invalidation is manual", { subjectType: "engineering", count: 5 }),
    lesson("F", "When the cache key misses the locale", { count: 3, date: "2026-02-01" }),
    lesson("B", "When cache invalidation runs on save", { project: "shop" }),
    lesson("A", "When cache invalidation hits guide pages", {}),
  ];
  const found = searchLessons(lessons, {
    text: "cache invalidation guide",
    project: "shop",
    subjectType: "engineering",
  });
  assert.deepEqual(
    found.map((match) => match.source),
    ["A/review.md", "B/review.md", "C/review.md", "D/review.md", "F/review.md"],
  );
});

test("parseStore reads valid lines and names the first corrupt one", () => {
  const line = JSON.stringify(stored);
  assert.deepEqual(parseStore(`${line}\n\n${line}\n`), [stored, stored]);
  const corrupt: { name: string; text: string; line: number }[] = [
    { name: "truncated JSON", text: `${line}\n{"pattern": "When`, line: 2 },
    {
      name: "count not a positive integer",
      text: JSON.stringify({ ...stored, count: 0 }),
      line: 1,
    },
    { name: "field of the wrong type", text: JSON.stringify({ ...stored, lens: 4 }), line: 1 },
  ];
  for (const { name, text, line: number } of corrupt) {
    assert.throws(
      () => parseStore(text),
      { name: "StoreError", message: new RegExp(`line ${number}\\b`) },
      name,
    );
  }
});

test("searchLessons ranks the more often seen lesson first when everything else ties", () => {
  const found = searchLessons(
    [
      lesson("rare", "When the cache is cold", { count: 1 }),
      lesson("frequent", "When the cache is warm", { count: 3 }),
    ],
    { text: "cache", project: "shop" },
  );
  assert.deepEqual(
    found.map((match) => match.source),
    ["frequent/review.md", "rare/review.md"],
  );
});

test("searchLessons returns nothing when no term matches", () => {
  const found = searchLessons([lesson("G", "When nobody reads the docs", {})], {
    text: "cache invalidation",
    project: "blog",
  });
  assert.deepEqual(found, []);
});
