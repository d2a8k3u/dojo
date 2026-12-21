import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = join(import.meta.dirname, "..", "scripts", "lessons.ts");

function run(args: string[]) {
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

test("lessons CLI adds, merges and finds lessons, and rejects invalid input without writing", () => {
  const store = join(mkdtempSync(join(tmpdir(), "sparring-lessons-")), "data", "lessons.jsonl");
  const lesson = {
    store,
    pattern: "When a job is enqueued inside a transaction",
    ask: "Does the job run before the transaction commits?",
    lens: "4 Failure and consistency",
    "subject-type": "engineering",
    project: "shop",
    source: ".agent-docs/orders/review.md",
    date: "2026-12-21",
  };
  const add = (flags: Record<string, string>) =>
    run(["add", ...Object.entries(flags).flatMap(([flag, value]) => [`--${flag}`, value])]);

  const added = add(lesson);
  assert.equal(added.status, 0, added.stderr);
  assert.equal(added.stdout.trim(), "added");

  const merged = add(lesson);
  assert.equal(merged.stdout.trim(), "merged, seen 2 times");

  const query = ["--store", store, "--query", "enqueue job transaction", "--project", "shop"];
  const found = run(["search", ...query]);
  assert.equal(found.status, 0, found.stderr);
  assert.match(found.stdout, /When a job is enqueued inside a transaction/);
  assert.match(found.stdout, /Does the job run before the transaction commits\?/);
  assert.match(found.stdout, /seen 2x/);

  const before = readFileSync(store, "utf8");
  const rejected = add({ ...lesson, pattern: "x".repeat(201) });
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /pattern is longer than 200 characters/);
  assert.equal(readFileSync(store, "utf8"), before);
});

test("lessons CLI finds nothing in a store that does not exist yet", () => {
  const store = join(mkdtempSync(join(tmpdir(), "sparring-lessons-")), "lessons.jsonl");
  const found = run(["search", "--store", store, "--query", "cache", "--project", "shop"]);
  assert.equal(found.status, 0, found.stderr);
  assert.equal(found.stdout.trim(), "no lessons found");
});

function newStore(): string {
  return join(mkdtempSync(join(tmpdir(), "dojo-lessons-")), "lessons.jsonl");
}

function addFlags(store: string, pattern: string, extra: string[] = []): string[] {
  return [
    "add",
    ...["--store", store, "--pattern", pattern, "--ask", "What fails first?"],
    ...["--lens", "4 Failure and consistency", "--subject-type", "engineering"],
    ...["--project", "shop", "--source", "chat 2026-12-21", ...extra],
  ];
}

function storedLessons(store: string): { date: string }[] {
  return readFileSync(store, "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

test("lessons CLI keeps every lesson when several adds run at the same time", async () => {
  const store = newStore();
  const topics = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel"];
  const exits = await Promise.all(
    topics.map(
      (topic) =>
        new Promise<number | null>((resolve) => {
          const child = spawn(process.execPath, [script, ...addFlags(store, `When ${topic} runs`)]);
          child.on("close", resolve);
        }),
    ),
  );
  assert.ok(
    exits.every((code) => code === 0),
    `exit codes ${exits.join(", ")}`,
  );
  assert.equal(storedLessons(store).length, topics.length);
});

test("lessons CLI takes over a stale lock and gives up on a fresh one", () => {
  const store = newStore();
  const lock = `${store}.lock`;
  writeFileSync(lock, "");
  const minuteAgo = new Date(Date.now() - 60_000);
  utimesSync(lock, minuteAgo, minuteAgo);
  assert.equal(run(addFlags(store, "When alpha runs")).status, 0);

  writeFileSync(lock, "");
  const blocked = run(addFlags(store, "When bravo runs"));
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /lessons store is locked/);
  assert.equal(storedLessons(store).length, 1);
});

test("lessons CLI refuses to add over a corrupt store and leaves it untouched", () => {
  const store = newStore();
  writeFileSync(store, '{"pattern": "When\n');
  const result = run(addFlags(store, "When alpha runs"));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /line 1/);
  assert.equal(readFileSync(store, "utf8"), '{"pattern": "When\n');
});

test("lessons CLI answers a mistyped flag with the usage, not a stack trace", () => {
  const result = run(["search", "--store", newStore(), "--subjecttype", "engineering"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage:/);
  assert.doesNotMatch(result.stderr, /\n\s+at /);
});

test("lessons CLI search trims the subject type like add does", () => {
  const args = ["search", "--store", newStore(), "--query", "cache", "--project", "shop"];
  const result = run([...args, "--subject-type", " engineering "]);
  assert.equal(result.status, 0, result.stderr);
});

test("lessons CLI dates a lesson with the local day of the machine", () => {
  for (const zone of ["Pacific/Kiritimati", "Etc/GMT+12"]) {
    const store = newStore();
    const result = spawnSync(process.execPath, [script, ...addFlags(store, "When alpha runs")], {
      encoding: "utf8",
      env: { ...process.env, TZ: zone },
    });
    assert.equal(result.status, 0, result.stderr);
    const localDay = new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date());
    assert.equal(storedLessons(store)[0]?.date, localDay, zone);
  }
});
