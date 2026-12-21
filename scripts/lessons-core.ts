export const SUBJECT_TYPES = ["engineering", "business", "writing", "mixed"] as const;
export type SubjectType = (typeof SUBJECT_TYPES)[number];

export type Lesson = {
  readonly pattern: string;
  readonly ask: string;
  readonly lens: string;
  readonly subjectType: SubjectType;
  readonly project: string;
  readonly source: string;
  readonly date: string;
  readonly count: number;
};

export type LessonInput = Omit<Lesson, "count">;

export type Parsed<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

export const MAX_TEXT_CHARS = 200;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

type RawFields = Record<string, string | undefined>;

export function isSubjectType(value: string): value is SubjectType {
  return (SUBJECT_TYPES as readonly string[]).includes(value);
}

function isCalendarDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function requiredText(raw: RawFields, field: string, maxChars = Infinity): Parsed<string> {
  const value = raw[field]?.trim() ?? "";
  if (value === "") return { ok: false, error: `${field} is required` };
  if (value.length > maxChars) {
    return { ok: false, error: `${field} is longer than ${maxChars} characters` };
  }
  return { ok: true, value };
}

export type AddResult = {
  readonly lessons: readonly Lesson[];
  readonly stored: Lesson;
  readonly merged: boolean;
};

export const MERGE_SIMILARITY = 0.8;
const MIN_TERM_CHARS = 3;
const STOP_WORDS: ReadonlySet<string> = new Set(
  `about after all and any are but can does for from has have how into its not one our should
  that the then there this was were what when where which while who why will with would you
  your`.split(/\s+/),
);

export function terms(text: string): ReadonlySet<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.filter((word) => word.length >= MIN_TERM_CHARS && !STOP_WORDS.has(word)));
}

function similarity(left: ReadonlySet<string>, right: ReadonlySet<string>): number {
  const union = new Set([...left, ...right]);
  if (union.size === 0) return 0;
  const shared = [...left].filter((term) => right.has(term)).length;
  return shared / union.size;
}

function isSameLesson(existing: Lesson, next: LessonInput): boolean {
  return (
    existing.project === next.project &&
    existing.lens === next.lens &&
    similarity(terms(existing.pattern), terms(next.pattern)) >= MERGE_SIMILARITY
  );
}

function mergeInto(existing: Lesson, next: LessonInput): Lesson {
  const nextIsNewer = next.date >= existing.date;
  return {
    ...existing,
    count: existing.count + 1,
    date: nextIsNewer ? next.date : existing.date,
    source: nextIsNewer ? next.source : existing.source,
  };
}

export function addLesson(lessons: readonly Lesson[], next: LessonInput): AddResult {
  const existing = lessons.find((candidate) => isSameLesson(candidate, next));
  if (!existing) {
    const stored = { ...next, count: 1 };
    return { lessons: [...lessons, stored], stored, merged: false };
  }
  const stored = mergeInto(existing, next);
  return {
    lessons: lessons.map((candidate) => (candidate === existing ? stored : candidate)),
    stored,
    merged: true,
  };
}

export type LessonQuery = {
  readonly text: string;
  readonly project: string;
  readonly subjectType?: SubjectType;
  readonly limit?: number;
};

export const SEARCH_LIMIT = 5;

type Ranked = { readonly lesson: Lesson; readonly relevance: number };

function relevance(lesson: Lesson, queryTerms: ReadonlySet<string>): number {
  const lessonTerms = terms(`${lesson.pattern} ${lesson.ask} ${lesson.lens}`);
  return [...queryTerms].filter((term) => lessonTerms.has(term)).length;
}

function byRank(query: LessonQuery): (left: Ranked, right: Ranked) => number {
  const sameProject = (ranked: Ranked) => Number(ranked.lesson.project === query.project);
  const sameType = (ranked: Ranked) => Number(ranked.lesson.subjectType === query.subjectType);
  return (left, right) =>
    right.relevance - left.relevance ||
    sameProject(right) - sameProject(left) ||
    sameType(right) - sameType(left) ||
    right.lesson.count - left.lesson.count ||
    right.lesson.date.localeCompare(left.lesson.date);
}

export function searchLessons(lessons: readonly Lesson[], query: LessonQuery): Lesson[] {
  const queryTerms = terms(query.text);
  return lessons
    .map((lesson) => ({ lesson, relevance: relevance(lesson, queryTerms) }))
    .filter((ranked) => ranked.relevance > 0)
    .sort(byRank(query))
    .slice(0, query.limit ?? SEARCH_LIMIT)
    .map((ranked) => ranked.lesson);
}

export class StoreError extends Error {
  override name = "StoreError";
}

function stringFields(value: unknown): RawFields | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const fields: RawFields = {};
  for (const [key, field] of Object.entries(value)) {
    if (typeof field === "string") fields[key] = field;
  }
  return fields;
}

function parseStoredLesson(line: string): Parsed<Lesson> {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return { ok: false, error: "not valid JSON" };
  }
  const fields = stringFields(value);
  if (!fields) return { ok: false, error: "not a JSON object" };
  const parsed = parseLessonInput(fields);
  if (!parsed.ok) return parsed;
  const count = (value as { count?: unknown }).count;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1) {
    return { ok: false, error: "count must be a positive integer" };
  }
  return { ok: true, value: { ...parsed.value, count } };
}

export function parseStore(text: string): Lesson[] {
  const lessons: Lesson[] = [];
  for (const [index, line] of text.split("\n").entries()) {
    if (line.trim() === "") continue;
    const parsed = parseStoredLesson(line);
    if (!parsed.ok) throw new StoreError(`lessons store line ${index + 1}: ${parsed.error}`);
    lessons.push(parsed.value);
  }
  return lessons;
}

export function serializeStore(lessons: readonly Lesson[]): string {
  return lessons.map((lesson) => `${JSON.stringify(lesson)}\n`).join("");
}

export function parseLessonInput(raw: RawFields): Parsed<LessonInput> {
  const pattern = requiredText(raw, "pattern", MAX_TEXT_CHARS);
  if (!pattern.ok) return pattern;
  const ask = requiredText(raw, "ask", MAX_TEXT_CHARS);
  if (!ask.ok) return ask;
  const lens = requiredText(raw, "lens");
  if (!lens.ok) return lens;
  const project = requiredText(raw, "project");
  if (!project.ok) return project;
  const source = requiredText(raw, "source");
  if (!source.ok) return source;
  const subjectType = raw.subjectType?.trim() ?? "";
  if (!isSubjectType(subjectType)) {
    return { ok: false, error: `subjectType must be one of ${SUBJECT_TYPES.join(", ")}` };
  }
  const date = raw.date?.trim() ?? "";
  if (!isCalendarDate(date)) return { ok: false, error: "date must be a real day as YYYY-MM-DD" };
  return {
    ok: true,
    value: {
      pattern: pattern.value,
      ask: ask.value,
      lens: lens.value,
      subjectType,
      project: project.value,
      source: source.value,
      date,
    },
  };
}
