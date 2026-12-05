/**
 * MCS academic analytics — pure, deterministic calculations.
 *
 * Rules (documented, shown to users in the app):
 * - A missing mark (null) is "not assessed", never zero.
 * - A record is "complete" only when every subject assigned to the student has a mark.
 * - Student mean = average of the marks present.
 * - O' Level pass = mark >= 40 (grade E or better on the existing O' Level scale).
 *   A' Level uses the existing points scale; no pass rate is invented for A' Level.
 * - O' Level and A' Level are never combined in one mean, grade distribution or ranking.
 * - Rankings use dense ranking on mean (ties share a position, next is +1),
 *   matching the database's position calculation, and include complete records only.
 */
import { EducationLevel, marksToGrade, marksToPoints, scaleFor } from './grading';

export const SUBJECT_COLUMNS = {
  Mathematics: 'math',
  English: 'english',
  Biology: 'biology',
  Physics: 'physics',
  Chemistry: 'chemistry',
  'Physical Education': 'physical_education',
  IRE: 'ire',
  History: 'history',
  Geography: 'geography',
} as const;
export type SubjectName = keyof typeof SUBJECT_COLUMNS;
export const SUBJECT_NAMES = Object.keys(SUBJECT_COLUMNS) as SubjectName[];

export const O_LEVEL_PASS_MARK = 40;

export interface AnalyticsRecord {
  resultId: string;
  studentId: string;
  name: string;
  admission: string;
  level: EducationLevel;
  className: string | null;
  stream: string | null;
  yearId: string;
  yearName: string;
  term: string;
  published: boolean;
  assigned: SubjectName[];
  marks: Partial<Record<SubjectName, number | null>>;
}

export function round1(n: number) {
  return Math.round(n * 10) / 10;
}

export function recordSummary(r: AnalyticsRecord) {
  const present = r.assigned
    .map((s) => r.marks[s])
    .filter((m): m is number => typeof m === 'number');
  const complete = r.assigned.length > 0 && present.length === r.assigned.length;
  const mean = present.length ? round1(present.reduce((a, b) => a + b, 0) / present.length) : null;
  const points = r.level === 'A' ? present.reduce((a, m) => a + marksToPoints(m, 'A'), 0) : null;
  return {
    assessedSubjects: present.length,
    missingSubjects: r.assigned.length - present.length,
    complete,
    mean,
    points,
    grade: mean == null ? '-' : marksToGrade(Math.round(mean), r.level),
  };
}

export function assertSingleLevel(records: AnalyticsRecord[]) {
  const levels = new Set(records.map((r) => r.level));
  if (levels.size > 1) throw new Error("O' Level and A' Level records cannot be combined.");
}

export interface CohortStats {
  registered: number;
  assessed: number;
  complete: number;
  mean: number | null;
  passRate: number | null; // O' Level only
  highest: number | null;
  lowest: number | null;
}

/** registered = number of distinct students in scope (passed in, since they may have no record). */
export function cohortStats(records: AnalyticsRecord[], registered: number): CohortStats {
  assertSingleLevel(records);
  const means = records.map((r) => recordSummary(r).mean).filter((m): m is number => m != null);
  const level = records[0]?.level;
  const passes = records.filter((r) => {
    const m = recordSummary(r).mean;
    return m != null && m >= O_LEVEL_PASS_MARK;
  }).length;
  return {
    registered,
    assessed: means.length,
    complete: records.filter((r) => recordSummary(r).complete).length,
    mean: means.length ? round1(means.reduce((a, b) => a + b, 0) / means.length) : null,
    passRate: level === 'O' && means.length ? round1((passes / means.length) * 100) : null,
    highest: means.length ? Math.max(...means) : null,
    lowest: means.length ? Math.min(...means) : null,
  };
}

export function subjectStats(records: AnalyticsRecord[]) {
  assertSingleLevel(records);
  const level = records[0]?.level ?? 'O';
  return SUBJECT_NAMES.map((subject) => {
    const enrolled = records.filter((r) => r.assigned.includes(subject));
    const marks = enrolled.map((r) => r.marks[subject]).filter((m): m is number => typeof m === 'number');
    const passes = marks.filter((m) => m >= O_LEVEL_PASS_MARK).length;
    return {
      subject,
      enrolled: enrolled.length,
      assessed: marks.length,
      mean: marks.length ? round1(marks.reduce((a, b) => a + b, 0) / marks.length) : null,
      passRate: level === 'O' && marks.length ? round1((passes / marks.length) * 100) : null,
      highest: marks.length ? Math.max(...marks) : null,
      lowest: marks.length ? Math.min(...marks) : null,
    };
  }).filter((s) => s.enrolled > 0);
}

export function gradeDistribution(records: AnalyticsRecord[]) {
  assertSingleLevel(records);
  const level = records[0]?.level ?? 'O';
  const counts = new Map(scaleFor(level).map((b) => [b.grade, 0]));
  records.forEach((r) => {
    const g = recordSummary(r).grade;
    if (counts.has(g)) counts.set(g, (counts.get(g) ?? 0) + 1);
  });
  return [...counts.entries()].map(([grade, count]) => ({ grade, count }));
}

/** Dense ranking on mean; complete records only. */
export function rankRecords(records: AnalyticsRecord[]) {
  assertSingleLevel(records);
  const rows = records
    .map((r) => ({ r, s: recordSummary(r) }))
    .filter((x) => x.s.complete && x.s.mean != null)
    .sort((a, b) => b.s.mean! - a.s.mean! || a.r.name.localeCompare(b.r.name));
  let pos = 0;
  let last: number | null = null;
  return rows.map((x) => {
    if (x.s.mean !== last) pos += 1;
    last = x.s.mean;
    return { ...x, position: pos };
  });
}

export function groupBy<T>(items: T[], key: (t: T) => string) {
  const m = new Map<string, T[]>();
  items.forEach((i) => {
    const k = key(i);
    m.set(k, [...(m.get(k) ?? []), i]);
  });
  return m;
}

const TERM_ORDER: Record<string, number> = { 'Term 1': 1, 'Term 2': 2, 'Term 3': 3 };
export function periodKey(r: Pick<AnalyticsRecord, 'yearName' | 'term'>) {
  return `${r.yearName}|${TERM_ORDER[r.term] ?? 0}`;
}

export interface AtRiskRule {
  lowMean: number;
  dropBy: number;
}

/**
 * Flags a student when (a) their latest mean is below rule.lowMean, or
 * (b) their mean fell by at least rule.dropBy versus their previous recorded term.
 * Decline is only evaluated when two terms exist.
 */
export function atRisk(records: AnalyticsRecord[], rule: AtRiskRule) {
  const byStudent = groupBy(records, (r) => r.studentId);
  const out: {
    record: AnalyticsRecord;
    latest: number;
    previous: number | null;
    change: number | null;
    reasons: string[];
  }[] = [];
  byStudent.forEach((list) => {
    const withMean = list
      .map((r) => ({ r, m: recordSummary(r).mean }))
      .filter((x): x is { r: AnalyticsRecord; m: number } => x.m != null)
      .sort((a, b) => periodKey(a.r).localeCompare(periodKey(b.r)));
    if (!withMean.length) return;
    const latest = withMean[withMean.length - 1];
    const prev = withMean.length > 1 ? withMean[withMean.length - 2] : null;
    const change = prev ? round1(latest.m - prev.m) : null;
    const reasons: string[] = [];
    if (latest.m < rule.lowMean) reasons.push(`Mean below ${rule.lowMean}%`);
    if (change != null && change <= -rule.dropBy) reasons.push(`Dropped ${Math.abs(change)} points`);
    if (reasons.length) out.push({ record: latest.r, latest: latest.m, previous: prev?.m ?? null, change, reasons });
  });
  return out.sort((a, b) => a.latest - b.latest);
}

export function toCsv(rows: (string | number | null)[][]) {
  return rows
    .map((row) =>
      row
        .map((c) => {
          const v = c == null ? '' : String(c);
          return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
        })
        .join(','),
    )
    .join('\n');
}
