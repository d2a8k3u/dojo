import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDigest, type Entry } from "../scripts/session-digest-core.ts";

function at(seconds: number): string {
  return new Date(Date.UTC(2026, 11, 21, 10, 0, seconds)).toISOString();
}

function use(id: string, name: string, input: Record<string, unknown>, seconds: number) {
  return {
    type: "assistant",
    timestamp: at(seconds),
    message: { content: [{ type: "tool_use", id, name, input }] },
  };
}

function result(id: string, content: unknown, seconds: number, isError = false) {
  return {
    type: "user",
    timestamp: at(seconds),
    message: { content: [{ type: "tool_result", tool_use_id: id, is_error: isError, content }] },
  };
}

function prompt(content: unknown, seconds: number, extra: Record<string, unknown> = {}) {
  return { type: "user", timestamp: at(seconds), message: { content }, ...extra };
}

function entries(records: unknown[]): Entry[] {
  return records.map((value, index) => ({ line: index + 1, value }));
}

test("buildDigest pairs results with calls into failures, sizes and durations per tool", () => {
  const digest = buildDigest(
    entries([
      use("t1", "Bash", { command: "npm test" }, 0),
      result("t1", "Exit code 1\nfailing: 2", 3, true),
      use("t2", "Read", { file_path: "src/a.ts" }, 4),
      result("t2", [{ type: "text", text: "x".repeat(50) }], 5),
      use("t3", "Grep", { pattern: "TODO" }, 6),
    ]),
  );
  assert.deepEqual(
    digest.failed.map((call) => [call.number, call.name, call.target, call.errorLine]),
    [[1, "Bash", "npm test", "Exit code 1"]],
  );
  const rows = digest.perTool.map((tool) => [
    tool.name,
    tool.calls,
    tool.failed,
    tool.unfinished,
    tool.durationMs,
    tool.outputChars,
    tool.images,
  ]);
  assert.deepEqual(rows, [
    ["Read", 1, 0, 0, 1000, 50, 0],
    ["Bash", 1, 1, 0, 3000, 22, 0],
    ["Grep", 1, 0, 1, 0, 0, 0],
  ]);
});

test("buildDigest counts images in tool results separately from text", () => {
  const image = {
    type: "image",
    source: { type: "base64", media_type: "image/png", data: "iVBOR" },
  };
  const digest = buildDigest(
    entries([
      use("t1", "screenshot", { url: "http://localhost:3000" }, 0),
      result("t1", [image, { type: "text", text: "ok" }], 1),
    ]),
  );
  assert.equal(digest.calls[0]?.images, 1);
  assert.equal(digest.perTool[0]?.images, 1);
  assert.equal(digest.perTool[0]?.outputChars, 2);
});

test("buildDigest lists a call repeated with the same target, not a single one", () => {
  const digest = buildDigest(
    entries([
      use("t1", "Grep", { pattern: "TODO" }, 0),
      use("t2", "Read", { file_path: "a.ts" }, 1),
      use("t3", "Grep", { pattern: "TODO" }, 2),
      use("t4", "Read", { file_path: "b.ts" }, 3),
    ]),
  );
  assert.deepEqual(digest.repeated, [{ name: "Grep", target: "TODO", numbers: [1, 3] }]);
});

test("buildDigest tells long calls apart even when their first 80 characters match", () => {
  const prefix = `cd ${"packages/web/".repeat(8)} && npx vitest run`;
  const digest = buildDigest(
    entries([
      use("t1", "Bash", { command: `${prefix} a.test.ts` }, 0),
      use("t2", "Bash", { command: `${prefix} b.test.ts` }, 1),
    ]),
  );
  assert.deepEqual(digest.repeated, []);
});

test("buildDigest keeps user turns with their position, marks interruptions and clips long text", () => {
  const digest = buildDigest(
    entries([
      prompt("fix the build", 0),
      use("t1", "Bash", { command: "npm run build" }, 1),
      result("t1", "ok", 2),
      prompt([{ type: "text", text: "[Request interrupted by user]" }], 3),
      prompt("<system-reminder>injected</system-reminder>", 4, { isMeta: true }),
      prompt("y".repeat(101), 5),
      prompt("z".repeat(100), 6),
    ]),
  );
  assert.deepEqual(digest.turns, [
    { afterCall: 0, text: "fix the build", interrupted: false },
    { afterCall: 1, text: "[Request interrupted by user]", interrupted: true },
    { afterCall: 1, text: `${"y".repeat(100)}…`, interrupted: false },
    { afterCall: 1, text: "z".repeat(100), interrupted: false },
  ]);
});

test("buildDigest counts only human prompts as user turns", () => {
  const digest = buildDigest(
    entries([
      prompt("older prompt without origin", 0),
      use("t1", "Bash", { command: "ls" }, 1),
      prompt("typed by the user", 2, { origin: { kind: "human" } }),
      prompt("<task-notification>done</task-notification>", 3, {
        origin: { kind: "task-notification" },
      }),
      prompt("message from another session", 4, { origin: { kind: "peer" } }),
    ]),
  );
  assert.deepEqual(
    digest.turns.map((turn) => turn.text),
    ["older prompt without origin", "typed by the user"],
  );
});

test("buildDigest keeps the five largest outputs, biggest first", () => {
  const sizes = [10, 60, 30, 50, 20, 40];
  const records = sizes.flatMap((size, index) => [
    use(`t${index}`, "Read", { file_path: `f${index}.ts` }, index * 2),
    result(`t${index}`, "x".repeat(size), index * 2 + 1),
  ]);
  const digest = buildDigest(entries(records));
  assert.deepEqual(
    digest.largest.map((call) => call.number),
    [2, 4, 6, 3, 5],
  );
});

test("buildDigest redacts credentials in call targets", () => {
  const cases: { name: string; tool: string; input: Record<string, unknown>; secret: string }[] = [
    {
      name: "bearer token",
      tool: "Bash",
      input: { command: "curl -H 'Authorization: Bearer abc123' https://api.test" },
      secret: "abc123",
    },
    {
      name: "basic auth header",
      tool: "Bash",
      input: { command: "curl -H 'Authorization: Basic dXNlcjpwYXNz' https://api.test" },
      secret: "dXNlcjpwYXNz",
    },
    {
      name: "quoted assignment",
      tool: "Bash",
      input: { command: 'export API_KEY="sk-live-123" && deploy' },
      secret: "sk-live-123",
    },
    {
      name: "key in a JSON fallback target",
      tool: "mcp__vault__read",
      input: { api_key: "sk-live-456", region: "eu" },
      secret: "sk-live-456",
    },
    {
      name: "password flag",
      tool: "Bash",
      input: { command: "psql --password hunter2 -h db" },
      secret: "hunter2",
    },
    {
      name: "curl user and password",
      tool: "Bash",
      input: { command: "curl -u admin:hunter3 https://api.test" },
      secret: "hunter3",
    },
    {
      name: "credentials in a URL",
      tool: "Bash",
      input: { command: "git clone https://bob:ghp_x9@github.test/r.git" },
      secret: "ghp_x9",
    },
    {
      name: "cloud secret variable",
      tool: "Bash",
      input: { command: "AWS_SECRET_ACCESS_KEY=wJalrX aws s3 ls" },
      secret: "wJalrX",
    },
  ];
  for (const { name, tool, input, secret } of cases) {
    const records = [use("t1", tool, input, 0), result("t1", "denied", 1, true)];
    const digest = buildDigest(entries(records));
    const target = digest.failed[0]?.target ?? "";
    assert.ok(!target.includes(secret), `${name}: ${target}`);
    assert.match(target, /\[redacted\]/, name);
  }
});

test("buildDigest fails loudly when the transcript is not what it expects", () => {
  assert.throws(() => buildDigest(entries([{ type: "system" }, { type: "cost-state" }])), {
    name: "TranscriptError",
    message: /no assistant records.*system, cost-state/,
  });
  assert.throws(
    () => buildDigest(entries([prompt("hi", 0), { type: "assistant", message: { content: 7 } }])),
    { name: "TranscriptError", message: /line 2/ },
  );
});

test("buildDigest points a moved session to where it went", () => {
  const continued = { type: "continued-in", sessionId: "old", continuedInSessionId: "abc-123" };
  assert.throws(() => buildDigest(entries([continued])), {
    name: "TranscriptError",
    message: /continued in session abc-123/,
  });
  const relocated = { type: "relocated", sessionId: "old", relocatedCwd: "/work/shop" };
  assert.throws(() => buildDigest(entries([relocated])), {
    name: "TranscriptError",
    message: /moved to \/work\/shop/,
  });
});
