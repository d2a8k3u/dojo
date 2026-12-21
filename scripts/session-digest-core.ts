export type Entry = { readonly line: number; readonly value: unknown };

export type ToolCall = {
  readonly number: number;
  readonly name: string;
  readonly target: string;
  readonly failed: boolean;
  readonly finished: boolean;
  readonly durationMs: number;
  readonly outputChars: number;
  readonly images: number;
  readonly errorLine?: string;
};

export type UserTurn = {
  readonly afterCall: number;
  readonly text: string;
  readonly interrupted: boolean;
};

export type ToolTotals = {
  readonly name: string;
  readonly calls: number;
  readonly failed: number;
  readonly unfinished: number;
  readonly durationMs: number;
  readonly outputChars: number;
  readonly images: number;
};

export type Repeated = {
  readonly name: string;
  readonly target: string;
  readonly numbers: number[];
};

export type Digest = {
  readonly calls: readonly ToolCall[];
  readonly failed: readonly ToolCall[];
  readonly repeated: readonly Repeated[];
  readonly turns: readonly UserTurn[];
  readonly largest: readonly ToolCall[];
  readonly perTool: readonly ToolTotals[];
};

export class TranscriptError extends Error {
  override name = "TranscriptError";
}

const TARGET_KEYS = ["command", "file_path", "pattern", "query", "url", "skill", "description"];
export const TARGET_CHARS = 80;
const ERROR_CHARS = 120;
const TURN_CHARS = 100;
export const LARGEST_COUNT = 5;
const INTERRUPT_MARKER = "[Request interrupted by user";
const CREDENTIAL_PATTERNS: readonly (readonly [RegExp, string])[] = [
  [/\b(bearer|basic)(\s+)[^\s'"]+/gi, "$1$2[redacted]"],
  [
    /((?:token|passw(?:or)?d|secret|api[_-]?key|access[_-]?key)[a-z_]*["']?\s*[=:]\s*["']?)[^\s'"&,}]+/gi,
    "$1[redacted]",
  ],
  [/(--(?:password|token|secret)[=\s]+)[^\s'"]+/gi, "$1[redacted]"],
  [/(\s-u\s+[^\s:]+:)[^\s'"]+/g, "$1[redacted]"],
  [/(:\/\/[^/\s:@]+:)[^/\s@]+@/g, "$1[redacted]@"],
];

type JsonObject = Record<string, unknown>;

type OpenCall = {
  id: string;
  number: number;
  name: string;
  target: string;
  startedAt: string;
  finishedAt?: string;
  failed: boolean;
  outputChars: number;
  images: number;
  errorLine?: string;
};

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function clip(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars)}…` : text;
}

function redact(text: string): string {
  return CREDENTIAL_PATTERNS.reduce((result, [pattern, replacement]) => {
    return result.replace(pattern, replacement);
  }, text);
}

function quotable(text: string, maxChars: number): string {
  return clip(redact(text), maxChars);
}

function contentOf(entry: Entry, record: JsonObject): string | JsonObject[] {
  const content = isObject(record.message) ? record.message.content : undefined;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.filter(isObject);
  const type = asString(record.type);
  throw new TranscriptError(`line ${entry.line}: ${type} record has no message content`);
}

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter(isObject)
    .filter((block) => block.type === "text")
    .map((block) => asString(block.text))
    .join("\n");
}

function imageCount(content: unknown): number {
  if (!Array.isArray(content)) return 0;
  return content.filter(isObject).filter((block) => block.type === "image").length;
}

function targetOf(input: unknown): string {
  if (!isObject(input)) return "";
  const key = TARGET_KEYS.find((candidate) => typeof input[candidate] === "string");
  return redact(key ? asString(input[key]) : JSON.stringify(input));
}

function movedTo(record: JsonObject): string | undefined {
  if (record.type === "continued-in") {
    return `continued in session ${asString(record.continuedInSessionId)}`;
  }
  if (record.type === "relocated") return `moved to ${asString(record.relocatedCwd)}`;
  return undefined;
}

function isFromHuman(record: JsonObject): boolean {
  return !isObject(record.origin) || record.origin.kind === "human";
}

function durationMs(call: OpenCall): number {
  if (call.finishedAt === undefined) return 0;
  const elapsed = Date.parse(call.finishedAt) - Date.parse(call.startedAt);
  return Number.isFinite(elapsed) && elapsed > 0 ? elapsed : 0;
}

function toToolCall(call: OpenCall): ToolCall {
  return {
    number: call.number,
    name: call.name,
    target: call.target,
    failed: call.failed,
    finished: call.finishedAt !== undefined,
    durationMs: durationMs(call),
    outputChars: call.outputChars,
    images: call.images,
    ...(call.errorLine === undefined ? {} : { errorLine: call.errorLine }),
  };
}

function totalsPerTool(calls: readonly ToolCall[]): ToolTotals[] {
  const totals = new Map<string, ToolTotals>();
  for (const call of calls) {
    const current = totals.get(call.name) ?? {
      name: call.name,
      calls: 0,
      failed: 0,
      unfinished: 0,
      durationMs: 0,
      outputChars: 0,
      images: 0,
    };
    totals.set(call.name, {
      ...current,
      calls: current.calls + 1,
      failed: current.failed + Number(call.failed),
      unfinished: current.unfinished + Number(!call.finished),
      durationMs: current.durationMs + call.durationMs,
      outputChars: current.outputChars + call.outputChars,
      images: current.images + call.images,
    });
  }
  return [...totals.values()].sort((left, right) => right.outputChars - left.outputChars);
}

function repeatedCalls(calls: readonly ToolCall[]): Repeated[] {
  const groups = new Map<string, Repeated>();
  for (const call of calls) {
    const key = `${call.name}\u0000${call.target}`;
    const group = groups.get(key) ?? { name: call.name, target: call.target, numbers: [] };
    groups.set(key, { ...group, numbers: [...group.numbers, call.number] });
  }
  return [...groups.values()].filter((group) => group.numbers.length > 1);
}

function recordResult(call: OpenCall, block: JsonObject, finishedAt: string): void {
  const output = textOf(block.content);
  call.finishedAt = finishedAt;
  call.failed = block.is_error === true;
  call.outputChars = output.length;
  call.images = imageCount(block.content);
  if (call.failed) {
    const firstLine = output.split("\n").find((line) => line.trim() !== "") ?? "";
    call.errorLine = quotable(firstLine.trim(), ERROR_CHARS);
  }
}

export function buildDigest(entries: readonly Entry[]): Digest {
  const open: OpenCall[] = [];
  const byId = new Map<string, OpenCall>();
  const turns: UserTurn[] = [];
  const typesSeen = new Set<string>();
  let sawAssistant = false;
  let moved: string | undefined;

  for (const entry of entries) {
    if (!isObject(entry.value)) continue;
    const record = entry.value;
    const type = asString(record.type);
    typesSeen.add(type);
    moved = movedTo(record) ?? moved;
    const timestamp = asString(record.timestamp);

    if (type === "assistant") {
      sawAssistant = true;
      const content = contentOf(entry, record);
      if (typeof content === "string") continue;
      for (const block of content.filter((candidate) => candidate.type === "tool_use")) {
        const call: OpenCall = {
          id: asString(block.id),
          number: open.length + 1,
          name: asString(block.name),
          target: targetOf(block.input),
          startedAt: timestamp,
          failed: false,
          outputChars: 0,
          images: 0,
        };
        open.push(call);
        byId.set(call.id, call);
      }
    }

    if (type === "user" && record.isMeta !== true) {
      const content = contentOf(entry, record);
      const results =
        typeof content === "string" ? [] : content.filter((block) => block.type === "tool_result");
      for (const block of results) {
        const call = byId.get(asString(block.tool_use_id));
        if (call) recordResult(call, block, timestamp);
      }
      const text = results.length === 0 && isFromHuman(record) ? textOf(content) : "";
      if (text.trim() !== "") {
        turns.push({
          afterCall: open.length,
          text: quotable(text.trim(), TURN_CHARS),
          interrupted: text.startsWith(INTERRUPT_MARKER),
        });
      }
    }
  }

  if (!sawAssistant && moved !== undefined) {
    throw new TranscriptError(`this transcript is a stub: the session ${moved}`);
  }
  if (!sawAssistant) {
    throw new TranscriptError(
      `no assistant records; record types found: ${[...typesSeen].join(", ") || "none"}`,
    );
  }

  const calls = open.map(toToolCall);
  return {
    calls,
    failed: calls.filter((call) => call.failed),
    repeated: repeatedCalls(calls),
    turns,
    largest: calls
      .filter((call) => call.outputChars > 0)
      .sort((left, right) => right.outputChars - left.outputChars)
      .slice(0, LARGEST_COUNT),
    perTool: totalsPerTool(calls),
  };
}
