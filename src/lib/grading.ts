export type EducationLevel = 'O' | 'A';

export interface GradeBand {
  grade: string;
  min: number;
  max: number;
  points: number;
  descriptor?: string;
}

/** A' Level (UACE) scale — points based. */
export const A_LEVEL_SCALE: GradeBand[] = [
  { grade: 'A', min: 80, max: 100, points: 5 },
  { grade: 'B', min: 70, max: 79, points: 4 },
  { grade: 'C', min: 60, max: 69, points: 3 },
  { grade: 'D', min: 50, max: 59, points: 2 },
  { grade: 'E', min: 0, max: 49, points: 1 },
];

/** O' Level (UCE 2026) scale — achievement levels, no points. */
export const O_LEVEL_SCALE: GradeBand[] = [
  { grade: 'A', min: 70, max: 100, points: 0, descriptor: 'Exceptional' },
  { grade: 'B', min: 60, max: 69, points: 0, descriptor: 'Outstanding' },
  { grade: 'C', min: 50, max: 59, points: 0, descriptor: 'Satisfactory' },
  { grade: 'D', min: 45, max: 49, points: 0, descriptor: 'Basic' },
  { grade: 'E', min: 40, max: 44, points: 0, descriptor: 'Elementary' },
  { grade: 'F', min: 0, max: 39, points: 0, descriptor: 'Below basic competency' },
];

export function scaleFor(level: EducationLevel): GradeBand[] {
  return level === 'A' ? A_LEVEL_SCALE : O_LEVEL_SCALE;
}

export function isPointsBased(level: EducationLevel) {
  return level === 'A';
}

export function levelLabel(level: EducationLevel) {
  return level === 'A' ? "A' Level" : "O' Level";
}

/** Backwards-compatible A' Level helpers. */
export const GRADE_SCALE = A_LEVEL_SCALE;

export function marksToGrade(marks: number | null | undefined, level: EducationLevel = 'A'): string {
  if (marks == null) return '-';
  const band = scaleFor(level).find((b) => marks >= b.min && marks <= b.max);
  return band?.grade ?? (level === 'A' ? 'E' : 'F');
}

export function marksToDescriptor(marks: number | null | undefined, level: EducationLevel = 'O'): string {
  if (marks == null) return '';
  const band = scaleFor(level).find((b) => marks >= b.min && marks <= b.max);
  return band?.descriptor ?? '';
}

export function marksToPoints(marks: number | null | undefined, level: EducationLevel = 'A'): number {
  if (marks == null || level !== 'A') return 0;
  const band = A_LEVEL_SCALE.find((b) => marks >= b.min && marks <= b.max);
  return band?.points ?? 1;
}

export function gradingLegend(level: EducationLevel): string {
  if (level === 'A') {
    return "A' Level grading: 80-100 = A (5 pts), 70-79 = B (4 pts), 60-69 = C (3 pts), 50-59 = D (2 pts), 0-49 = E (1 pt).";
  }
  return "O' Level grading: 70-100 = A (Exceptional), 60-69 = B (Outstanding), 50-59 = C (Satisfactory), 45-49 = D (Basic), 40-44 = E (Elementary), below 40 = F.";
}

export const GRADING_LEGEND = gradingLegend('A');

export interface SubjectMark {
  label: string;
  marks: number | null;
}

export function summarise(subjects: SubjectMark[], level: EducationLevel = 'A') {
  const active = subjects.filter((s) => s.marks != null) as { label: string; marks: number }[];
  const total = active.reduce((sum, s) => sum + s.marks, 0);
  const average = active.length ? Math.round((total / active.length) * 10) / 10 : 0;
  const points = active.reduce((sum, s) => sum + marksToPoints(s.marks, level), 0);
  return {
    active,
    total,
    average,
    points,
    maxTotal: active.length * 100,
    overallGrade: active.length ? marksToGrade(Math.round(average), level) : '-',
  };
}

/** Position = rank by total (desc) within a class/term/year cohort. */
export function computePositions<T extends { key: string; total: number }>(rows: T[]) {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  const positions = new Map<string, number>();
  let lastTotal: number | null = null;
  let lastPos = 0;
  sorted.forEach((row, i) => {
    const pos = lastTotal === row.total ? lastPos : i + 1;
    positions.set(row.key, pos);
    lastTotal = row.total;
    lastPos = pos;
  });
  return positions;
}

/** Subject pools per section. */
export const O_LEVEL_SUBJECTS = [
  'Mathematics',
  'English',
  'Biology',
  'Physics',
  'Chemistry',
  'Physical Education',
  'IRE',
  'History',
  'Geography',
];

export const A_LEVEL_SUBJECTS = [
  'Mathematics',
  'Biology',
  'Physics',
  'Chemistry',
  'History',
  'Geography',
  'IRE',
  'English',
  'Physical Education',
];

export function subjectsForLevel(level: EducationLevel) {
  return level === 'A' ? A_LEVEL_SUBJECTS : O_LEVEL_SUBJECTS;
}

/** Classes per section. */
export const O_LEVEL_CLASSES = ['S1', 'S2', 'S3', 'S4'];
export const A_LEVEL_CLASSES = ['S5', 'S6'];

export function classesForLevel(level: EducationLevel) {
  return level === 'A' ? A_LEVEL_CLASSES : O_LEVEL_CLASSES;
}

/** Streams per section: O' Level is East/West, A' Level is Arts/Science. */
export const O_LEVEL_STREAMS = ['East', 'West'];
export const A_LEVEL_STREAMS = ['Arts', 'Science'];

export function streamsForLevel(level: EducationLevel) {
  return level === 'A' ? A_LEVEL_STREAMS : O_LEVEL_STREAMS;
}

