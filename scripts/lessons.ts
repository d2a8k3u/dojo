import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeSync,
} from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import {
  addLesson,
  isSubjectType,
  type Lesson,
  parseLessonInput,
  parseStore,
  StoreError,
  SUBJECT_TYPES,
  type SubjectType,
  searchLessons,
  serializeStore,
} from "./lessons-core.ts";

const USAGE = `Usage:
  node lessons.ts add --store <file> --pattern <text> --ask <text> --lens <lens> --subject-type <${SUBJECT_TYPES.join("|")}> --project <name> --source <path> [--date YYYY-MM-DD]
  node lessons.ts search --store <file> --query <words> --project <name> [--subject-type <type>] [--limit <n>]`;

const LOCK_TIMEOUT_MS = 2000;
const LOCK_RETRY_MS = 20;
const STALE_LOCK_MS = 30_000;

class UsageError extends Error {}
class LockedError extends Error {}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && "code" in error && error.code === code;
}

function pause(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function isStale(lock: string): boolean {
  try {
    return Date.now() - statSync(lock).mtimeMs > STALE_LOCK_MS;
  } catch (error) {
    if (hasCode(error, "ENOENT")) return false;
    throw error;
  }
}

function acquireLock(lock: string): void {
  const deadline = Date.now() + LOCK_TIMEOUT_MS;
  for (;;) {
    try {
      closeSync(openSync(lock, "wx"));
      return;
    } catch (error) {
      if (!hasCode(error, "EEXIST")) throw error;
    }
    if (isStale(lock)) {
      rmSync(lock, { force: true });
      continue;
    }
    if (Date.now() > deadline) {
      throw new LockedError(`lessons store is locked by another process: ${lock}`);
    }
    pause(LOCK_RETRY_MS);
  }
}

function withStoreLock<T>(path: string, change: () => T): T {
  mkdirSync(dirname(path), { recursive: true });
  const lock = `${path}.lock`;
  acquireLock(lock);
  try {
    return change();
  } finally {
    rmSync(lock, { force: true });
  }
}

function readStore(path: string): Lesson[] {
  return existsSync(path) ? parseStore(readFileSync(path, "utf8")) : [];
}

function writeStore(path: string, lessons: readonly Lesson[]): void {
  const temporary = `${path}.${process.pid}.tmp`;
  const descriptor = openSync(temporary, "w");
  try {
    writeSync(descriptor, serializeStore(lessons));
    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
  renameSync(temporary, path);
}

function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatLesson(lesson: Lesson): string {
  return `${lesson.pattern} Ask: ${lesson.ask} (${lesson.lens}; ${lesson.project}; seen ${lesson.count}x; ${lesson.date}; ${lesson.source})`;
}

function optionalSubjectType(value: string | undefined): SubjectType | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (!isSubjectType(trimmed)) {
    throw new UsageError(`subject type must be one of ${SUBJECT_TYPES.join(", ")}`);
  }
  return trimmed;
}

function required(value: string | undefined, flag: string): string {
  if (value === undefined || value.trim() === "") throw new UsageError(`--${flag} is required`);
  return value;
}

function add(values: Record<string, string | undefined>): string {
  const store = required(values.store, "store");
  const parsed = parseLessonInput({
    pattern: values.pattern,
    ask: values.ask,
    lens: values.lens,
    subjectType: values["subject-type"],
    project: values.project,
    source: values.source,
    date: values.date ?? today(),
  });
  if (!parsed.ok) throw new UsageError(parsed.error);
  const result = withStoreLock(store, () => {
    const next = addLesson(readStore(store), parsed.value);
    writeStore(store, next.lessons);
    return next;
  });
  return result.merged ? `merged, seen ${result.stored.count} times` : "added";
}

function search(values: Record<string, string | undefined>): string {
  const limit = values.limit === undefined ? undefined : Number(values.limit);
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
    throw new UsageError("--limit must be a positive integer");
  }
  const found = searchLessons(readStore(required(values.store, "store")), {
    text: required(values.query, "query"),
    project: required(values.project, "project"),
    subjectType: optionalSubjectType(values["subject-type"]),
    limit,
  });
  return found.length === 0 ? "no lessons found" : found.map(formatLesson).join("\n");
}

const OPTIONS = {
  store: { type: "string" },
  pattern: { type: "string" },
  ask: { type: "string" },
  lens: { type: "string" },
  "subject-type": { type: "string" },
  project: { type: "string" },
  source: { type: "string" },
  date: { type: "string" },
  query: { type: "string" },
  limit: { type: "string" },
} as const;

const PARSE_ARGS_ERROR_PREFIX = "ERR_PARSE_ARGS";

function isParseArgsError(error: unknown): error is TypeError {
  if (!(error instanceof TypeError) || !("code" in error)) return false;
  return String(error.code).startsWith(PARSE_ARGS_ERROR_PREFIX);
}

function parseCommandLine(argv: string[]) {
  try {
    return parseArgs({ args: argv, allowPositionals: true, options: OPTIONS });
  } catch (error) {
    if (isParseArgsError(error)) throw new UsageError(`${error.message}\n${USAGE}`);
    throw error;
  }
}

function main(argv: string[]): string {
  const { positionals, values } = parseCommandLine(argv);
  const [command] = positionals;
  if (command === "add") return add(values);
  if (command === "search") return search(values);
  throw new UsageError(USAGE);
}

try {
  console.log(main(process.argv.slice(2)));
} catch (error) {
  const expected =
    error instanceof UsageError || error instanceof StoreError || error instanceof LockedError;
  if (!expected) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
