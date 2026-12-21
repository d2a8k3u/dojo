import { readFileSync, statSync } from "node:fs";
import {
  buildDigest,
  clip,
  type Digest,
  type Entry,
  type Repeated,
  TARGET_CHARS,
  type ToolCall,
  type ToolTotals,
  TranscriptError,
  type UserTurn,
} from "./session-digest-core.ts";

const USAGE = "Usage: node session-digest.ts <transcript.jsonl>";
const BYTES_PER_MB = 1024 * 1024;
const MAX_TRANSCRIPT_MB = 256;

class UsageError extends Error {}

type Parsed = { readonly entries: Entry[]; readonly skippedLastLine: boolean };

function parseEntries(text: string): Parsed {
  const lines = text.split("\n");
  const lastIndex = lines.findLastIndex((line) => line.trim() !== "");
  const entries: Entry[] = [];
  for (const [index, line] of lines.entries()) {
    if (line.trim() === "") continue;
    try {
      entries.push({ line: index + 1, value: JSON.parse(line) });
    } catch {
      if (index === lastIndex) return { entries, skippedLastLine: true };
      throw new TranscriptError(`line ${index + 1}: not valid JSON`);
    }
  }
  return { entries, skippedLastLine: false };
}

function readTranscript(path: string): string {
  const megabytes = statSync(path).size / BYTES_PER_MB;
  if (megabytes > MAX_TRANSCRIPT_MB) {
    throw new TranscriptError(
      `transcript is ${Math.round(megabytes)} MB, above the ${MAX_TRANSCRIPT_MB} MB the digest reads; split it or review a shorter session`,
    );
  }
  return readFileSync(path, "utf8");
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

function target(text: string): string {
  return `\`${clip(text, TARGET_CHARS)}\``;
}

function call(item: ToolCall): string {
  return `#${item.number} ${item.name} ${target(item.target)}`;
}

function failedLine(item: ToolCall): string {
  return `${call(item)}: ${item.errorLine ?? ""}`;
}

function largestLine(item: ToolCall): string {
  return `${call(item)}: ${item.outputChars} chars`;
}

function repeatedLine(group: Repeated): string {
  const numbers = group.numbers.map((number) => `#${number}`).join(", ");
  return `${group.name} ${target(group.target)} x${group.numbers.length}: ${numbers}`;
}

function turnLine(turn: UserTurn): string {
  const marker = turn.interrupted ? " [interrupted]" : "";
  return `after call #${turn.afterCall}${marker}: ${turn.text}`;
}

function toolLine(tool: ToolTotals): string {
  const counts = `${tool.calls} calls, ${tool.failed} failed, ${tool.unfinished} unfinished`;
  const images = tool.images > 0 ? `, ${tool.images} images` : "";
  return `${tool.name}: ${counts}, ${seconds(tool.durationMs)}, ${tool.outputChars} chars${images}`;
}

function section(title: string, lines: string[]): string {
  return `${title}\n${lines.length === 0 ? "none" : lines.join("\n")}`;
}

function render(digest: Digest, skippedLastLine: boolean): string {
  const totals = `${digest.calls.length} tool calls, ${digest.failed.length} failed, ${digest.turns.length} user turns`;
  const skipped = skippedLastLine
    ? " The digest skipped an incomplete last line, which a session still being written leaves behind."
    : "";
  return [
    `Session digest: ${totals}. Output size in characters stands in for token cost.${skipped}`,
    section("Failed calls", digest.failed.map(failedLine)),
    section("Repeated calls", digest.repeated.map(repeatedLine)),
    section("User turns", digest.turns.map(turnLine)),
    section("Largest outputs", digest.largest.map(largestLine)),
    section("Per tool", digest.perTool.map(toolLine)),
  ].join("\n\n");
}

function main(argv: string[]): string {
  const [path] = argv;
  if (path === undefined) throw new UsageError(USAGE);
  const { entries, skippedLastLine } = parseEntries(readTranscript(path));
  return render(buildDigest(entries), skippedLastLine);
}

try {
  console.log(main(process.argv.slice(2)));
} catch (error) {
  if (!(error instanceof UsageError || error instanceof TranscriptError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
