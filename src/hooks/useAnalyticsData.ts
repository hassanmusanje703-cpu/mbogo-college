import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AnalyticsRecord, SUBJECT_COLUMNS, SUBJECT_NAMES, SubjectName } from '@/lib/analytics';
import { EducationLevel } from '@/lib/grading';

export interface StudentLite {
  id: string;
  name: string;
  level: EducationLevel;
  className: string | null;
  stream: string | null;
}

async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await build(from, from + size - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < size) break;
  }
  return out;
}

/** Loads every result the signed-in admin may see (RLS-enforced) plus student registrations. */
export function useAnalyticsData() {
  return useQuery({
    queryKey: ['analytics-data'],
    queryFn: async () => {
      const [years, students, subjects, results] = await Promise.all([
        supabase.from('academic_years').select('id,name,is_current').order('start_date', { ascending: false }),
        fetchAll<any>((a, b) => supabase.from('profiles').select('id,full_name,level,class,stream').range(a, b)),
        fetchAll<any>((a, b) => supabase.from('student_subjects').select('profile_id,subject_name').range(a, b)),
        fetchAll<any>((a, b) =>
          supabase
            .from('results')
            .select(`id,student_id,academic_year_id,term,is_published,${Object.values(SUBJECT_COLUMNS).join(',')},profiles!results_student_id_fkey(full_name,admission_number,level,class,stream),academic_years(name)`)
            .range(a, b),
        ),
      ]);
      if (years.error) throw years.error;
      const assigned = new Map<string, SubjectName[]>();
      subjects.forEach((s) => {
        if (!SUBJECT_NAMES.includes(s.subject_name)) return;
        assigned.set(s.profile_id, [...(assigned.get(s.profile_id) ?? []), s.subject_name]);
      });
      const records: AnalyticsRecord[] = results
        .filter((r) => r.profiles)
        .map((r) => ({
          resultId: r.id,
          studentId: r.student_id,
          name: r.profiles.full_name,
          admission: r.profiles.admission_number,
          level: (r.profiles.level === 'A' ? 'A' : 'O') as EducationLevel,
          className: r.profiles.class,
          stream: r.profiles.stream,
          yearId: r.academic_year_id,
          yearName: r.academic_years?.name ?? '—',
          term: r.term,
          published: r.is_published,
          assigned: assigned.get(r.student_id) ?? [],
          marks: Object.fromEntries(SUBJECT_NAMES.map((s) => [s, r[SUBJECT_COLUMNS[s]] ?? null])),
        }));
      const studentList: StudentLite[] = students.map((s) => ({
        id: s.id,
        name: s.full_name,
        level: s.level === 'A' ? 'A' : 'O',
        className: s.class,
        stream: s.stream,
      }));
      return { years: years.data ?? [], students: studentList, records };
    },
  });
}
