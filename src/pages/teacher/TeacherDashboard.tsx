import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';
import { EducationLevel, levelLabel, marksToGrade } from '@/lib/grading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { BookOpen, GraduationCap, Loader2, LogOut, Save, Search } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

interface Student {
  id: string;
  full_name: string;
  admission_number: string | null;
  class: string | null;
  stream?: string | null;
  level: string | null;
}

interface AcademicYear {
  id: string;
  name: string;
  is_current: boolean;
}

const SUBJECT_TO_COLUMN: Record<string, string> = {
  'Mathematics': 'math',
  'English': 'english',
  'Biology': 'biology',
  'Physics': 'physics',
  'Chemistry': 'chemistry',
  'Physical Education': 'physical_education',
  'IRE': 'ire',
  'History': 'history',
  'Geography': 'geography',
};

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [teacherName, setTeacherName] = useState('');
  const [teacherLevel, setTeacherLevel] = useState<EducationLevel | null>(null);
  const [teacherClasses, setTeacherClasses] = useState<string[]>([]);
  const [teacherStreams, setTeacherStreams] = useState<string[]>([]);
  const [mySubjects, setMySubjects] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [yearId, setYearId] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [students, setStudents] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  useEffect(() => {
    if (user) init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const init = async () => {
    try {
      const [teacherRes, subjectRes, yearRes] = await Promise.all([
        supabase.from('teachers').select('full_name, level, classes, streams').eq('user_id', user!.id).maybeSingle(),
        supabase.from('teacher_subjects').select('subject_name').eq('user_id', user!.id),
        supabase.from('academic_years').select('id, name, is_current').order('start_date', { ascending: false }),
      ]);
      setTeacherName(teacherRes.data?.full_name || user?.email || '');
      setTeacherLevel(teacherRes.data?.level === 'A' ? 'A' : 'O');
      setTeacherClasses(teacherRes.data?.classes || []);
      setTeacherStreams(teacherRes.data?.streams || []);
      const subs = (subjectRes.data || []).map((s) => s.subject_name);
      setMySubjects(subs);
      setSubject(subs[0] || '');
      const yrs = yearRes.data || [];
      setYears(yrs);
      const current = yrs.find((y) => y.is_current) ?? yrs[0];
      if (current) setYearId(current.id);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (subject && yearId && term && teacherLevel) loadStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, yearId, term, teacherLevel, teacherClasses, teacherStreams]);

  const loadStudents = async () => {
    setLoadingStudents(true);
    try {
      const { data: assigned, error: assignedError } = await supabase
        .from('student_subjects')
        .select('profile_id')
        .eq('subject_name', subject);
      if (assignedError) throw assignedError;

      const ids = (assigned || []).map((a) => a.profile_id);
      if (ids.length === 0) {
        setStudents([]);
        setMarks({});
        return;
      }

      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, admission_number, class, stream, level')
        .in('id', ids)
        .order('full_name');
      if (profileError) throw profileError;

      // Teachers only see students of their own level, registered class and registered stream
      const levelStudents = (profiles || []).filter((p) => {
        if ((p.level === 'A' ? 'A' : 'O') !== teacherLevel) return false;
        if (teacherClasses.length > 0 && !(p.class && teacherClasses.includes(p.class))) return false;
        if (teacherStreams.length > 0 && !(p.stream && teacherStreams.includes(p.stream))) return false;
        return true;
      });

      const column = SUBJECT_TO_COLUMN[subject];
      const { data: existing, error: resultError } = await supabase
        .from('results')
        .select(`student_id, ${column}`)
        .eq('academic_year_id', yearId)
        .eq('term', term)
        .in('student_id', ids);
      if (resultError) throw resultError;

      const preset: Record<string, string> = {};
      (existing as any[] | null)?.forEach((r) => {
        const value = r[column];
        if (value != null) preset[r.student_id] = String(value);
      });

      setStudents(levelStudents);
      setMarks(preset);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setLoadingStudents(false);
    }
  };

  const saveMark = async (studentId: string, silent = false) => {
    const raw = marks[studentId];
    if (raw === undefined || raw === '') {
      if (!silent) toast({ variant: 'destructive', title: 'No mark', description: 'Enter a mark before saving.' });
      return false;
    }
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      if (!silent) toast({ variant: 'destructive', title: 'Invalid mark', description: 'Marks must be a whole number between 0 and 100.' });
      return false;
    }
    const { error } = await supabase.rpc('save_subject_mark', {
      _student_id: studentId,
      _academic_year_id: yearId,
      _term: term,
      _subject: subject,
      _mark: value,
    });
    if (error) {
      if (!silent) toast({ variant: 'destructive', title: 'Could not save', description: error.message });
      return false;
    }
    return true;
  };

  const handleSaveOne = async (studentId: string) => {
    setSavingId(studentId);
    const ok = await saveMark(studentId);
    setSavingId(null);
    if (ok) toast({ title: 'Mark saved', description: `${subject} mark recorded.` });
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    let saved = 0;
    let failed = 0;
    for (const student of students) {
      if (marks[student.id] === undefined || marks[student.id] === '') continue;
      const ok = await saveMark(student.id, true);
      ok ? saved++ : failed++;
    }
    setSavingAll(false);
    toast({
      variant: failed ? 'destructive' : undefined,
      title: failed ? 'Some marks failed' : 'Marks submitted',
      description: `${saved} saved${failed ? `, ${failed} failed` : ''}. Reports recompile automatically.`,
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        (s.admission_number || '').toLowerCase().includes(q) ||
        (s.class || '').toLowerCase().includes(q) ||
        (s.stream || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <PortalShell title="Teacher Portal" subtitle={`${teacherName}${teacherLevel ? ` — ${levelLabel(teacherLevel)}` : ''}`}>
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : mySubjects.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <BookOpen className="h-14 w-14 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No subject assigned</h3>
              <p className="text-muted-foreground">
                Ask the administrator to assign you a subject before entering marks.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Enter marks</CardTitle>
                <CardDescription>
                  You can only submit marks for your own subject. Every teacher's marks combine
                  automatically into one final student report.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select value={subject} onValueChange={setSubject}>
                    <SelectTrigger className="min-h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {mySubjects.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Academic year</Label>
                  <Select value={yearId} onValueChange={setYearId}>
                    <SelectTrigger className="min-h-11"><SelectValue placeholder="Select year" /></SelectTrigger>
                    <SelectContent>
                      {years.map((y) => (
                        <SelectItem key={y.id} value={y.id}>
                          {y.name}{y.is_current ? ' (Current)' : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Term</Label>
                  <Select value={term} onValueChange={setTerm}>
                    <SelectTrigger className="min-h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Term 1">Term 1</SelectItem>
                      <SelectItem value="Term 2">Term 2</SelectItem>
                      <SelectItem value="Term 3">Term 3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <CardTitle className="text-lg">
                    {subject} — students ({filtered.length})
                  </CardTitle>
                  <Button
                    onClick={handleSaveAll}
                    disabled={savingAll || filtered.length === 0}
                    className="gradient-primary shadow-button min-h-11"
                  >
                    {savingAll ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                    Submit all marks
                  </Button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name, admission number or class"
                    className="pl-9 min-h-11"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {loadingStudents ? (
                  <Skeleton className="h-40 w-full" />
                ) : filtered.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    No students are registered for {subject} yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filtered.map((student) => {
                      const level: EducationLevel = student.level === 'A' ? 'A' : 'O';
                      const raw = marks[student.id] ?? '';
                      const numeric = raw === '' ? null : Number(raw);
                      return (
                        <div
                          key={student.id}
                          className="flex flex-col sm:flex-row sm:items-center gap-3 border rounded-lg p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-medium truncate">{student.full_name}</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                              <Badge variant="outline">Adm: {student.admission_number || '—'}</Badge>
                              {student.class && <Badge variant="secondary">{student.class}</Badge>}
                              {student.stream && <Badge variant="outline">{student.stream}</Badge>}
                              <Badge>{levelLabel(level)}</Badge>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              inputMode="numeric"
                              placeholder="0-100"
                              aria-label={`${subject} mark for ${student.full_name}`}
                              value={raw}
                              onChange={(e) => setMarks({ ...marks, [student.id]: e.target.value })}
                              className="w-24 min-h-11"
                            />
                            <span className="w-8 text-center font-semibold">
                              {numeric != null && numeric >= 0 && numeric <= 100
                                ? marksToGrade(numeric, level)
                                : '—'}
                            </span>
                            <Button
                              variant="outline"
                              onClick={() => handleSaveOne(student.id)}
                              disabled={savingId === student.id}
                              className="min-h-11"
                            >
                              {savingId === student.id
                                ? <Loader2 className="h-4 w-4 animate-spin" />
                                : 'Save'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </PortalShell>
  );
}
