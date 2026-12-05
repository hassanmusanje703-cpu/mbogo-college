import { useMemo } from 'react';
import { Link, NavLink, Navigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend,
} from 'recharts';
import { AlertTriangle, Download, Info, Printer } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAnalyticsData, StudentLite } from '@/hooks/useAnalyticsData';
import {
  AnalyticsRecord, atRisk, cohortStats, gradeDistribution, groupBy, periodKey, rankRecords,
  recordSummary, subjectStats, toCsv, O_LEVEL_PASS_MARK, SUBJECT_NAMES,
} from '@/lib/analytics';
import { classesForLevel, EducationLevel, levelLabel, streamsForLevel } from '@/lib/grading';
import { cn } from '@/lib/utils';

export const SECTIONS = [
  { key: 'overview', label: 'School overview' },
  { key: 'olevel', label: "O' Level" },
  { key: 'alevel', label: "A' Level" },
  { key: 'classes', label: 'Class & stream' },
  { key: 'subjects', label: 'Subjects' },
  { key: 'students', label: 'Student profiles' },
  { key: 'comparison', label: 'Term comparison' },
  { key: 'rankings', label: 'Rankings' },
  { key: 'at-risk', label: 'At-risk' },
  { key: 'reports', label: 'Report centre' },
] as const;
type SectionKey = (typeof SECTIONS)[number]['key'];

const TERMS = ['Term 1', 'Term 2', 'Term 3'];
const fmt = (n: number | null | undefined, suffix = '') => (n == null ? '—' : `${n}${suffix}`);

function Kpi({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Panel({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="rounded-xl border bg-card shadow-sm">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-extrabold">{title}</h2>
        {note && <p className="text-xs text-muted-foreground mt-0.5">{note}</p>}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">{children}</div>
  );
}

function DataTable({ head, rows }: { head: string[]; rows: (string | number | null)[][] }) {
  if (!rows.length) return <Empty>No records match the current filters.</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left">
            {head.map((h) => (
              <th key={h} className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-muted-foreground whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0 hover:bg-muted/30">
              {r.map((c, j) => (
                <td key={j} className="px-3 py-2 whitespace-nowrap tabular-nums">{c ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function download(name: string, rows: (string | number | null)[][]) {
  const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

const FilterSelect = ({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[];
}) => (
  <label className="flex flex-col gap-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
    {label}
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 min-w-[130px] rounded-lg border bg-card px-2 text-sm font-semibold normal-case tracking-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

function levelRows(records: AnalyticsRecord[]) {
  return records.map((r) => {
    const s = recordSummary(r);
    return [r.admission, r.name, r.className, r.stream, r.yearName, r.term, s.mean, s.grade,
      r.level === 'A' ? s.points : null, `${s.assessedSubjects}/${r.assigned.length}`, r.published ? 'Published' : 'Draft'];
  });
}
const RECORD_HEAD = ['Adm. No.', 'Student', 'Class', 'Stream', 'Year', 'Term', 'Mean %', 'Grade', 'Points', 'Subjects marked', 'Status'];

export default function AnalyticsPage() {
  const { section = 'overview' } = useParams();
  const [params, setParams] = useSearchParams();
  const { data, isLoading, error } = useAnalyticsData();

  const sectionKey = section as SectionKey;
  const forcedLevel: EducationLevel | null = sectionKey === 'olevel' ? 'O' : sectionKey === 'alevel' ? 'A' : null;
  const level = (forcedLevel ?? (params.get('level') === 'A' ? 'A' : 'O')) as EducationLevel;
  const defaultYear = data?.years.find((y: any) => y.is_current)?.id ?? 'all';
  const year = params.get('year') ?? defaultYear;
  const term = params.get('term') ?? 'all';
  const klass = params.get('class') ?? 'all';
  const stream = params.get('stream') ?? 'all';
  const lowMean = Number(params.get('low') ?? O_LEVEL_PASS_MARK);
  const dropBy = Number(params.get('drop') ?? 10);

  const set = (k: string, v: string) =>
    setParams((prev) => {
      const n = new URLSearchParams(prev);
      n.set(k, v);
      if (k === 'level') { n.delete('class'); n.delete('stream'); }
      return n;
    });

  const scopeStudents = (s: StudentLite) =>
    s.level === level && (klass === 'all' || s.className === klass) && (stream === 'all' || s.stream === stream);
  const scopeRecord = (r: AnalyticsRecord) =>
    r.level === level && (klass === 'all' || r.className === klass) && (stream === 'all' || r.stream === stream);

  const allLevelRecords = useMemo(() => (data?.records ?? []).filter(scopeRecord), [data, level, klass, stream]);
  const records = useMemo(
    () => allLevelRecords.filter((r) => (year === 'all' || r.yearId === year) && (term === 'all' || r.term === term)),
    [allLevelRecords, year, term],
  );
  const registered = (data?.students ?? []).filter(scopeStudents).length;

  if (!SECTIONS.some((s) => s.key === section)) return <Navigate to="/admin/analytics" replace />;

  const filterBar = (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3 shadow-sm print:hidden">
      <FilterSelect label="Academic year" value={year} onChange={(v) => set('year', v)}
        options={[{ value: 'all', label: 'All years' }, ...(data?.years ?? []).map((y: any) => ({ value: y.id, label: y.name }))]} />
      {sectionKey !== 'comparison' && sectionKey !== 'at-risk' && (
        <FilterSelect label="Term" value={term} onChange={(v) => set('term', v)}
          options={[{ value: 'all', label: 'All terms' }, ...TERMS.map((t) => ({ value: t, label: t }))]} />
      )}
      {!forcedLevel && (
        <FilterSelect label="Division" value={level} onChange={(v) => set('level', v)}
          options={[{ value: 'O', label: "O' Level" }, { value: 'A', label: "A' Level" }]} />
      )}
      <FilterSelect label="Class" value={klass} onChange={(v) => set('class', v)}
        options={[{ value: 'all', label: 'All classes' }, ...classesForLevel(level).map((c) => ({ value: c, label: c }))]} />
      <FilterSelect label="Stream" value={stream} onChange={(v) => set('stream', v)}
        options={[{ value: 'all', label: 'All streams' }, ...streamsForLevel(level).map((c) => ({ value: c, label: c }))]} />
      <p className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
        <Info className="h-3.5 w-3.5" /> Examination filter unavailable: results are stored per term, not per exam.
      </p>
    </div>
  );

  const stats = cohortStats(records, registered);
  const subj = subjectStats(records);

  let body: React.ReactNode = null;
  if (sectionKey === 'overview' || sectionKey === 'olevel' || sectionKey === 'alevel') {
    const dist = gradeDistribution(records);
    body = (
      <>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Kpi label="Registered students" value={stats.registered} hint={levelLabel(level)} />
          <Kpi label="Assessed" value={stats.assessed} hint="records with at least one mark" />
          <Kpi label="Complete records" value={stats.complete} hint="all assigned subjects marked" />
          <Kpi label="Mean score" value={fmt(stats.mean, '%')} />
          {level === 'O'
            ? <Kpi label="Pass rate" value={fmt(stats.passRate, '%')} hint={`mean ≥ ${O_LEVEL_PASS_MARK}%`} />
            : <Kpi label="Highest mean" value={fmt(stats.highest, '%')} />}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Grade distribution" note={`Overall grade from each record's mean on the ${levelLabel(level)} scale.`}>
            {records.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={dist}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="grade" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" name="Students" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} /></BarChart>
              </ResponsiveContainer>
            ) : <Empty>No results yet for these filters. Teachers' marks appear here once entered.</Empty>}
          </Panel>
          <Panel title="Subject means">
            {subj.some((s) => s.mean != null) ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={subj.filter((s) => s.mean != null)} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" domain={[0, 100]} /><YAxis type="category" dataKey="subject" width={110} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="mean" name="Mean %" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty>No subject marks recorded for these filters.</Empty>}
          </Panel>
        </div>
        <Panel title="Records in scope"><DataTable head={RECORD_HEAD} rows={levelRows(records)} /></Panel>
      </>
    );
  } else if (sectionKey === 'classes') {
    const groups = groupBy(records, (r) => `${r.className ?? 'No class'} ${r.stream ?? ''}`.trim());
    const rows = [...groups.entries()].sort().map(([k, list]) => {
      const reg = (data?.students ?? []).filter((s) => scopeStudents(s) && `${s.className ?? 'No class'} ${s.stream ?? ''}`.trim() === k).length;
      const st = cohortStats(list, reg);
      return { k, ...st };
    });
    body = (
      <>
        <Panel title="Mean by class & stream">
          {rows.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="k" /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="mean" name="Mean %" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          ) : <Empty>No results for these filters.</Empty>}
        </Panel>
        <Panel title="Class & stream table">
          <DataTable head={['Class / stream', 'Registered', 'Assessed', 'Complete', 'Mean %', ...(level === 'O' ? ['Pass rate %'] : []), 'Highest', 'Lowest']}
            rows={rows.map((r) => [r.k, r.registered, r.assessed, r.complete, r.mean, ...(level === 'O' ? [r.passRate] : []), r.highest, r.lowest])} />
        </Panel>
      </>
    );
  } else if (sectionKey === 'subjects') {
    body = (
      <Panel title={`Subject performance — ${levelLabel(level)}`} note="Only students registered for a subject are counted; missing marks are excluded, not treated as zero.">
        <DataTable head={['Subject', 'Enrolled', 'Assessed', 'Mean %', ...(level === 'O' ? ['Pass rate %'] : []), 'Highest', 'Lowest']}
          rows={subj.map((s) => [s.subject, s.enrolled, s.assessed, s.mean, ...(level === 'O' ? [s.passRate] : []), s.highest, s.lowest])} />
      </Panel>
    );
  } else if (sectionKey === 'students') {
    const q = (params.get('q') ?? '').toLowerCase();
    const sid = params.get('student');
    const matches = (data?.students ?? []).filter((s) => scopeStudents(s) && (!q || s.name.toLowerCase().includes(q))).slice(0, 50);
    const history = allLevelRecords.filter((r) => r.studentId === sid).sort((a, b) => periodKey(a).localeCompare(periodKey(b)));
    const chart = history.map((r) => ({ period: `${r.yearName} ${r.term}`, mean: recordSummary(r).mean }));
    body = (
      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <Panel title="Find a student">
          <Input placeholder="Search by name" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} className="mb-3" />
          <div className="flex flex-col gap-1 max-h-[420px] overflow-y-auto">
            {matches.map((s) => (
              <button key={s.id} type="button" onClick={() => set('student', s.id)}
                className={cn('rounded-lg px-3 py-2 text-left text-sm hover:bg-muted', sid === s.id && 'bg-secondary text-secondary-foreground font-bold')}>
                {s.name} <span className="text-xs text-muted-foreground">{s.className} {s.stream}</span>
              </button>
            ))}
            {!matches.length && <Empty>No students found.</Empty>}
          </div>
        </Panel>
        <Panel title="Performance history" note="All terms on record for this student (year/term filters not applied here).">
          {!sid ? <Empty>Select a student to see their history.</Empty> : !history.length ? <Empty>This student has no results on record yet.</Empty> : (
            <>
              {history.length > 1 && (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="period" /><YAxis domain={[0, 100]} /><Tooltip /><Line dataKey="mean" name="Mean %" stroke="hsl(var(--primary))" strokeWidth={2} /></LineChart>
                </ResponsiveContainer>
              )}
              <DataTable head={['Year', 'Term', ...SUBJECT_NAMES.filter((s) => history[0].assigned.includes(s)), 'Mean %', 'Grade']}
                rows={history.map((r) => { const s = recordSummary(r); return [r.yearName, r.term, ...SUBJECT_NAMES.filter((x) => r.assigned.includes(x)).map((x) => r.marks[x] ?? null), s.mean, s.grade]; })} />
            </>
          )}
        </Panel>
      </div>
    );
  } else if (sectionKey === 'comparison') {
    const scoped = allLevelRecords.filter((r) => year === 'all' || r.yearId === year);
    const periods = groupBy(scoped, (r) => `${r.yearName} ${r.term}`);
    const rows = [...periods.entries()].sort((a, b) => periodKey(a[1][0]).localeCompare(periodKey(b[1][0]))).map(([p, list]) => ({ p, ...cohortStats(list, registered) }));
    body = (
      <Panel title="Term-by-term comparison" note="Compares terms within one division. Exam-level comparison is not possible: the database keeps one result per student per term.">
        {rows.length < 2 ? <Empty>At least two terms with results are needed to compare. {rows.length === 1 && `Only ${rows[0].p} has results.`}</Empty> : (
          <>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={rows}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="p" /><YAxis domain={[0, 100]} /><Tooltip /><Legend /><Line dataKey="mean" name="Mean %" stroke="hsl(var(--primary))" strokeWidth={2} />{level === 'O' && <Line dataKey="passRate" name="Pass rate %" stroke="hsl(var(--accent))" strokeWidth={2} />}</LineChart>
            </ResponsiveContainer>
            <DataTable head={['Period', 'Assessed', 'Complete', 'Mean %', ...(level === 'O' ? ['Pass rate %'] : [])]} rows={rows.map((r) => [r.p, r.assessed, r.complete, r.mean, ...(level === 'O' ? [r.passRate] : [])])} />
          </>
        )}
      </Panel>
    );
  } else if (sectionKey === 'rankings') {
    const ready = year !== 'all' && term !== 'all';
    const ranked = ready ? rankRecords(records) : [];
    const excluded = records.length - ranked.length;
    body = (
      <Panel title="Rankings" note="Dense ranking by mean (ties share a position). Only complete records — every assigned subject marked — are ranked.">
        {!ready ? <Empty>Choose one academic year and one term to rank comparable results.</Empty>
          : ranked.length < 2 ? <Empty>Not enough complete results to rank ({ranked.length} complete, {excluded} incomplete).</Empty> : (
            <>
              {excluded > 0 && <p className="mb-3 text-xs text-warning font-semibold">{excluded} incomplete record(s) are not ranked.</p>}
              <DataTable head={['Pos.', 'Student', 'Class', 'Stream', 'Mean %', 'Grade', ...(level === 'A' ? ['Points'] : [])]}
                rows={ranked.map((x) => [x.position, x.r.name, x.r.className, x.r.stream, x.s.mean, x.s.grade, ...(level === 'A' ? [x.s.points] : [])])} />
            </>
          )}
      </Panel>
    );
  } else if (sectionKey === 'at-risk') {
    const scoped = allLevelRecords.filter((r) => year === 'all' || r.yearId === year);
    const flagged = atRisk(scoped, { lowMean, dropBy });
    body = (
      <Panel title="At-risk & declining students" note="Flagged when the latest mean is below the threshold, or dropped by the set amount versus the student's previous term. Decline needs two terms on record.">
        <div className="mb-4 flex flex-wrap gap-3">
          <label className="text-xs font-bold text-muted-foreground">Low mean below (%)
            <Input type="number" min={0} max={100} value={lowMean} onChange={(e) => set('low', e.target.value)} className="mt-1 w-28" /></label>
          <label className="text-xs font-bold text-muted-foreground">Drop of at least (points)
            <Input type="number" min={1} max={100} value={dropBy} onChange={(e) => set('drop', e.target.value)} className="mt-1 w-28" /></label>
        </div>
        <DataTable head={['Student', 'Class', 'Stream', 'Latest term', 'Latest mean %', 'Previous %', 'Change', 'Reason']}
          rows={flagged.map((f) => [f.record.name, f.record.className, f.record.stream, `${f.record.yearName} ${f.record.term}`, f.latest, f.previous, f.change, f.reasons.join('; ')])} />
      </Panel>
    );
  } else if (sectionKey === 'reports') {
    const rows = levelRows(records);
    body = (
      <Panel title="Report centre" note="Exports contain exactly the rows matching the filters above. No comments, attendance or signatures are stored, so none are included.">
        <div className="mb-4 flex flex-wrap gap-2 print:hidden">
          <Button onClick={() => download(`mcs-${level}-results.csv`, [RECORD_HEAD, ...rows])} disabled={!rows.length}><Download className="h-4 w-4 mr-2" />Download CSV (opens in Excel)</Button>
          <Button variant="outline" onClick={() => download(`mcs-${level}-subjects.csv`, [['Subject', 'Enrolled', 'Assessed', 'Mean %', 'Pass rate %', 'Highest', 'Lowest'], ...subj.map((s) => [s.subject, s.enrolled, s.assessed, s.mean, s.passRate, s.highest, s.lowest])])} disabled={!subj.length}><Download className="h-4 w-4 mr-2" />Subject summary CSV</Button>
          <Button variant="outline" onClick={() => window.print()} disabled={!rows.length}><Printer className="h-4 w-4 mr-2" />Print / save as PDF</Button>
        </div>
        <div className="hidden print:block mb-3"><h2 className="text-lg font-bold">Mbogo College School — {levelLabel(level)} results</h2></div>
        <DataTable head={RECORD_HEAD} rows={rows} />
      </Panel>
    );
  }

  return (
    <PortalShell title="Academic Analytics" subtitle={`${SECTIONS.find((s) => s.key === section)?.label} · ${levelLabel(level)}`}>
      <div className="space-y-4">
        <nav aria-label="Analytics sections" className="flex gap-1.5 overflow-x-auto pb-1 print:hidden">
          {SECTIONS.map((s) => (
            <NavLink key={s.key} to={`/admin/analytics/${s.key}?${params.toString()}`}
              className={() => cn('shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border',
                section === s.key ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-muted-foreground hover:text-foreground')}>
              {s.label}
            </NavLink>
          ))}
        </nav>
        {filterBar}
        {isLoading ? (
          <div className="grid gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
        ) : error ? (
          <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4" /> Could not load analytics: {(error as Error).message}
          </div>
        ) : (
          <>
            {data && !data.records.length && (
              <Empty>No results have been entered yet. Once teachers enter marks, analytics fill in automatically. <Link to="/admin/teachers" className="text-primary font-semibold underline">Manage teachers</Link></Empty>
            )}
            {body}
          </>
        )}
      </div>
    </PortalShell>
  );
}
