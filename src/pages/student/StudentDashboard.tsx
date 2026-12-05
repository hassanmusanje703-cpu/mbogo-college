import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';
import { printResultSlip } from '@/lib/resultSlip';
import { EducationLevel, subjectsForLevel } from '@/lib/grading';
import { ResultSlipView } from '@/components/ResultSlipView';
import { PortalShell } from '@/components/PortalShell';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { BookOpen, GraduationCap, LogOut, Printer } from 'lucide-react';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  photo_url: string | null;
  class: string | null;
  admission_number: string | null;
  level: string | null;
}

interface Result {
  id: string;
  term: string;
  math: number | null;
  english: number | null;
  biology: number | null;
  physics: number | null;
  chemistry: number | null;
  physical_education: number | null;
  ire: number | null;
  history: number | null;
  geography: number | null;
  total: number;
  grade: string;
  position: number | null;
  academic_years: { name: string };
}

const SUBJECT_TO_KEY: Record<string, keyof Result> = {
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

export default function StudentDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [registeredSubjects, setRegisteredSubjects] = useState<string[]>([]);

  useEffect(() => {
    if (user) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const fetchData = async () => {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user?.id)
        .single();
      if (profileError) throw profileError;
      setProfile(profileData);

      if (profileData.photo_url) {
        if (profileData.photo_url.startsWith('http')) {
          setPhotoUrl(profileData.photo_url);
        } else {
          const { data: signed } = await supabase.storage
            .from('student-photos')
            .createSignedUrl(profileData.photo_url, 3600);
          if (signed?.signedUrl) setPhotoUrl(signed.signedUrl);
        }
      }

      const { data: subjectsData } = await supabase
        .from('student_subjects')
        .select('subject_name')
        .eq('profile_id', profileData.id);
      setRegisteredSubjects(subjectsData?.map((s) => s.subject_name) || []);

      const { data: resultsData, error: resultsError } = await supabase
        .from('results')
        .select(`*, academic_years (name)`)
        .eq('student_id', profileData.id)
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      if (resultsError) throw resultsError;

      setResults(resultsData || []);
      if (resultsData?.length) setSelectedId(resultsData[0].id);
    } catch (error: any) {
      if (error.code !== 'PGRST116') {
        toast({ variant: 'destructive', title: 'Error', description: error.message });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      toast({ title: 'Logged Out', description: 'You have been logged out successfully.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const level: EducationLevel = profile?.level === 'A' ? 'A' : 'O';

  const slipSubjects = useMemo(() => {
    const result = results.find((r) => r.id === selectedId);
    if (!result) return [];
    const pool = subjectsForLevel(level);
    const chosen = registeredSubjects.length
      ? pool.filter((s) => registeredSubjects.includes(s))
      : pool;
    return chosen.map((label) => ({
      label,
      marks: (result[SUBJECT_TO_KEY[label]] as number | null) ?? null,
    }));
  }, [results, selectedId, registeredSubjects, level]);

  const selected = results.find((r) => r.id === selectedId);

  return (
    <PortalShell title="Student Portal" subtitle="Mbogo College School"><div className="max-w-4xl">
        {loading ? (
          <Skeleton className="h-[520px] w-full" />
        ) : results.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No results available</h3>
              <p className="text-muted-foreground">
                Your report will appear here as soon as your teachers submit their marks.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5 print:hidden">
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger className="min-h-11 sm:max-w-xs">
                  <SelectValue placeholder="Select report" />
                </SelectTrigger>
                <SelectContent>
                  {results.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.academic_years?.name} — {r.term}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                className="min-h-11 sm:ml-auto"
                disabled={!selected}
                onClick={() =>
                  selected &&
                  printResultSlip({
                    studentName: profile?.full_name || '',
                    admissionNumber: profile?.admission_number || '',
                    className: profile?.class || '',
                    academicYear: selected.academic_years?.name || '',
                    term: selected.term,
                    subjects: slipSubjects,
                    total: selected.total,
                    grade: selected.grade,
                    position: selected.position,
                    level,
                    photoUrl,
                  })
                }
              >
                <Printer className="h-4 w-4 mr-2" />
                Print / Save PDF
              </Button>
            </div>

            {selected && (
              <ResultSlipView
                studentName={profile?.full_name || ''}
                admissionNumber={profile?.admission_number}
                className={profile?.class}
                academicYear={selected.academic_years?.name || ''}
                term={selected.term}
                position={selected.position}
                level={level}
                subjects={slipSubjects}
                photoUrl={photoUrl}
              />
            )}
          </>
        )}
      </div>
    </PortalShell>
  );
}
