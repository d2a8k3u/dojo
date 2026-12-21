import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = join(import.meta.dirname, "..", "scripts", "session-digest.ts");

function transcript(lines: string[]): string {
  const path = join(mkdtempSync(join(tmpdir(), "sparring-digest-")), "session.jsonl");
  writeFileSync(path, `${lines.join("\n")}\n`);
  return path;
}

function run(args: string[]) {
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}

test("session-digest prints the digest sections for a transcript", () => {
  const path = transcript([
    JSON.stringify({ type: "user", message: { content: "fix it" } }),
    JSON.stringify({
      type: "assistant",
      message: {
        content: [{ type: "tool_use", id: "t1", name: "Bash", input: { command: "npm test" } }],
      },
    }),
    JSON.stringify({
      type: "user",
      message: {
        content: [{ type: "tool_result", tool_use_id: "t1", is_error: true, content: "Exit 1" }],
      },
    }),
  ]);
  const digest = run([path]);
  assert.equal(digest.status, 0, digest.stderr);
  assert.match(digest.stdout, /Failed calls\n#1 Bash `npm test`: Exit 1/);
  assert.match(digest.stdout, /User turns\nafter call #0: fix it/);
  assert.match(digest.stdout, /Per tool\nBash: 1 calls, 1 failed/);
});

test("session-digest exits with the line of a broken record or the usage", () => {
  const user = JSON.stringify({ type: "user", message: { content: "hi" } });
  const broken = run([transcript([user, "{not json", user])]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /line 2: not valid JSON/);

  const missing = run([]);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Usage: node session-digest\.ts <transcript\.jsonl>/);
});

function toolCall(command: string): string[] {
  return [
    JSON.stringify({
      type: "assistant",
      message: { content: [{ type: "tool_use", id: "t1", name: "Bash", input: { command } }] },
    }),
    JSON.stringify({
      type: "user",
      message: { content: [{ type: "tool_result", tool_use_id: "t1", content: "ok" }] },
    }),
  ];
}

test("session-digest skips an incomplete last line and says so", () => {
  const digest = run([transcript([...toolCall("npm test"), '{"type":"user","mess'])]);
  assert.equal(digest.status, 0, digest.stderr);
  assert.match(digest.stdout, /skipped an incomplete last line/);
});

test("session-digest clips long call targets in its output", () => {
  const command = `npx vitest run ${"packages/web/src/".repeat(6)}TAIL-MARKER.test.ts`;
  const digest = run([transcript(toolCall(command))]);
  assert.equal(digest.status, 0, digest.stderr);
  assert.match(digest.stdout, /…`/);
  assert.doesNotMatch(digest.stdout, /TAIL-MARKER/);
});

test("session-digest refuses a transcript above 256 MB before reading it", () => {
  const path = transcript([]);
  truncateSync(path, 257 * 1024 * 1024);
  const digest = run([path]);
  assert.equal(digest.status, 1);
  assert.match(digest.stderr, /257 MB.*256 MB/);
});
