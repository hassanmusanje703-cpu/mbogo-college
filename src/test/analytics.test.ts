import { describe, it, expect } from 'vitest';
import {
  AnalyticsRecord, atRisk, cohortStats, gradeDistribution, rankRecords, recordSummary, subjectStats, toCsv,
} from '@/lib/analytics';

const rec = (id: string, marks: AnalyticsRecord['marks'], extra: Partial<AnalyticsRecord> = {}): AnalyticsRecord => ({
  resultId: id, studentId: id, name: id, admission: id, level: 'O', className: 'S1', stream: 'East',
  yearId: 'y', yearName: '2026', term: 'Term 1', published: true,
  assigned: Object.keys(marks) as AnalyticsRecord['assigned'], marks, ...extra,
});

describe('recordSummary', () => {
  it('treats missing marks as not assessed, not zero', () => {
    const s = recordSummary(rec('a', { Mathematics: 80, English: null }));
    expect(s.mean).toBe(80);
    expect(s.complete).toBe(false);
    expect(s.missingSubjects).toBe(1);
  });
  it('computes A-Level points with the existing scale', () => {
    const s = recordSummary(rec('a', { Mathematics: 85, Physics: 72 }, { level: 'A' }));
    expect(s.points).toBe(9);
  });
});

describe('cohortStats', () => {
  it('counts registered and assessed separately and computes O-Level pass rate at 40', () => {
    const st = cohortStats([rec('a', { Mathematics: 39 }), rec('b', { Mathematics: 40 })], 5);
    expect(st.registered).toBe(5);
    expect(st.assessed).toBe(2);
    expect(st.passRate).toBe(50);
    expect(st.mean).toBe(39.5);
  });
  it('gives no pass rate for A-Level', () => {
    expect(cohortStats([rec('a', { Mathematics: 60 }, { level: 'A' })], 1).passRate).toBeNull();
  });
  it('refuses to combine O-Level and A-Level', () => {
    expect(() => cohortStats([rec('a', { Mathematics: 60 }), rec('b', { Mathematics: 60 }, { level: 'A' })], 2)).toThrow();
  });
});

describe('rankRecords', () => {
  it('uses dense ranking for ties and excludes incomplete records', () => {
    const r = rankRecords([
      rec('a', { Mathematics: 90 }), rec('b', { Mathematics: 90 }), rec('c', { Mathematics: 70 }),
      rec('d', { Mathematics: 99, English: null }),
    ]);
    expect(r.map((x) => [x.r.studentId, x.position])).toEqual([['a', 1], ['b', 1], ['c', 2]]);
  });
});

describe('subjectStats & grades', () => {
  it('ignores null marks in subject means', () => {
    const s = subjectStats([rec('a', { Mathematics: 50 }), rec('b', { Mathematics: null })]);
    expect(s[0]).toMatchObject({ enrolled: 2, assessed: 1, mean: 50 });
  });
  it('distributes O-Level grades', () => {
    const d = gradeDistribution([rec('a', { Mathematics: 75 }), rec('b', { Mathematics: 30 })]);
    expect(d.find((g) => g.grade === 'A')?.count).toBe(1);
    expect(d.find((g) => g.grade === 'F')?.count).toBe(1);
  });
});

describe('atRisk', () => {
  it('flags low mean and decline only when a previous term exists', () => {
    const out = atRisk([
      rec('a', { Mathematics: 70 }), rec('a', { Mathematics: 55 }, { term: 'Term 2', resultId: 'a2' }),
      rec('b', { Mathematics: 30 }),
    ], { lowMean: 40, dropBy: 10 });
    expect(out.map((o) => o.record.studentId).sort()).toEqual(['a', 'b']);
    expect(out.find((o) => o.record.studentId === 'a')?.change).toBe(-15);
    expect(out.find((o) => o.record.studentId === 'b')?.change).toBeNull();
  });
});

describe('toCsv', () => {
  it('escapes commas and quotes', () => {
    expect(toCsv([['a,b', 'x"y', null]])).toBe('"a,b","x""y",');
  });
});
