import schoolBadge from '@/assets/school-badge.jpeg';
import {
  EducationLevel,
  gradingLegend,
  levelLabel,
  marksToDescriptor,
  marksToGrade,
  marksToPoints,
} from '@/lib/grading';

export interface SlipSubject {
  label: string;
  marks: number | null;
}

export interface ResultSlipViewProps {
  studentName: string;
  admissionNumber?: string | null;
  className?: string | null;
  academicYear: string;
  term: string;
  position?: number | null;
  level: EducationLevel;
  subjects: SlipSubject[];
  photoUrl?: string | null;
}

export function ResultSlipView({
  studentName,
  admissionNumber,
  className,
  academicYear,
  term,
  position,
  level,
  subjects,
  photoUrl,
}: ResultSlipViewProps) {
  const pointsBased = level === 'A';
  const marked = subjects.filter((s) => s.marks != null) as { label: string; marks: number }[];
  const total = marked.reduce((sum, s) => sum + s.marks, 0);
  const maxTotal = marked.length * 100;
  const average = marked.length ? Math.round((total / marked.length) * 10) / 10 : 0;
  const totalPoints = marked.reduce((sum, s) => sum + marksToPoints(s.marks, level), 0);
  const overallGrade = marked.length ? marksToGrade(Math.round(average), level) : '-';

  const meta = [
    { label: "Student's Name", value: studentName },
    { label: 'Admission No.', value: admissionNumber || '—' },
    { label: 'Class', value: className || '—' },
    { label: 'Section', value: levelLabel(level) },
    { label: 'Academic Year', value: academicYear },
    { label: 'Term', value: term },
    { label: 'Position', value: position ? `${position}` : '—' },
  ];

  return (
    <div className="rounded-xl border bg-card text-card-foreground overflow-hidden shadow-lg print:shadow-none print:border-0">
      {/* Header */}
      <div className="gradient-hero text-white px-4 sm:px-8 py-6">
        <div className="flex items-center gap-4">
          <img
            src={schoolBadge}
            alt="Mbogo College School badge"
            className="h-16 w-16 sm:h-20 sm:w-20 rounded-full border-2 border-white/60 bg-white object-cover shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl font-bold tracking-wide truncate">
              MBOGO COLLEGE SCHOOL
            </h2>
            <p className="text-white/80 text-xs sm:text-sm italic">"Education is Value"</p>
            <p className="mt-1 text-sm sm:text-base font-semibold uppercase">
              {levelLabel(level)} Student Result Slip
            </p>
          </div>
          {photoUrl && (
            <img
              src={photoUrl}
              alt={studentName}
              className="hidden sm:block h-20 w-16 rounded object-cover border-2 border-white/60 ml-auto"
            />
          )}
        </div>
      </div>

      {/* Student details */}
      <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3 px-4 sm:px-8 py-5 border-b bg-muted/40">
        {meta.map((m) => (
          <div key={m.label} className="min-w-0">
            <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{m.label}</dt>
            <dd className="font-semibold truncate">{m.value}</dd>
          </div>
        ))}
      </dl>

      {/* Marks table */}
      <div className="px-4 sm:px-8 py-6 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr className="bg-primary text-primary-foreground">
              <th className="text-left font-semibold px-3 py-2.5">Subject</th>
              <th className="text-center font-semibold px-3 py-2.5 w-24">Marks</th>
              <th className="text-center font-semibold px-3 py-2.5 w-20">Grade</th>
              <th className="text-left font-semibold px-3 py-2.5 w-48">
                {pointsBased ? 'Points' : 'Achievement'}
              </th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((s, i) => (
              <tr key={s.label} className={i % 2 ? 'bg-muted/40' : undefined}>
                <td className="px-3 py-2.5 font-medium border-b">{s.label}</td>
                <td className="px-3 py-2.5 text-center border-b tabular-nums">
                  {s.marks != null ? `${s.marks}%` : '—'}
                </td>
                <td className="px-3 py-2.5 text-center border-b font-semibold">
                  {s.marks != null ? marksToGrade(s.marks, level) : '—'}
                </td>
                <td className="px-3 py-2.5 border-b text-muted-foreground">
                  {s.marks == null
                    ? 'Not yet submitted'
                    : pointsBased
                      ? `${marksToPoints(s.marks, level)} pts`
                      : marksToDescriptor(s.marks, level)}
                </td>
              </tr>
            ))}
            {subjects.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground border-b">
                  No subjects have been registered for this student yet.
                </td>
              </tr>
            )}
            <tr className="bg-primary/10 font-bold">
              <td className="px-3 py-3">TOTAL</td>
              <td className="px-3 py-3 text-center tabular-nums">
                {total} / {maxTotal || 0}
              </td>
              <td className="px-3 py-3 text-center">{overallGrade}</td>
              <td className="px-3 py-3">
                {pointsBased ? `${totalPoints} points` : `Average ${average}%`}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="px-4 sm:px-8 pb-6">
        <p className="text-xs text-muted-foreground leading-relaxed">{gradingLegend(level)}</p>
        <p className="text-xs text-muted-foreground mt-2">
          This slip is generated automatically from marks submitted by each subject teacher.
        </p>
      </div>
    </div>
  );
}
