import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, CheckCheck, Clock, Save, UserX, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSchoolDirectory } from '@/hooks/useSchoolDirectory';
import { PortalShell } from '@/components/PortalShell';
import { Choice, EmptyState, LoadError, Metric, Section } from '@/components/SchoolTools';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import { ATTENDANCE_STATUSES, AttendanceStatus, attendanceSummary, schoolDate } from '@/lib/schoolOperations';

export default function AttendancePage() {
  const { user, isAdmin, isTeacher } = useAuth();
  const directory = useSchoolDirectory();
  const [date, setDate] = useState(schoolDate());
  const [cohort, setCohort] = useState('all');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<Record<string, { status: AttendanceStatus; remarks: string }>>({});
  const [saving, setSaving] = useState(false);
  const editable = isAdmin || isTeacher;
  const records = useQuery({ queryKey: ['attendance', user?.id, date], enabled: !!user && !!date, queryFn: async () => {
    const out = [];
    for (let offset=0; ; offset+=1000) {
      const { data, error } = await supabase.from('attendance_records').select('*').eq('attendance_date',date).order('id').range(offset,offset+999);
      if (error) throw error; out.push(...(data ?? [])); if (!data || data.length<1000) break;
    }
    return out;
  }});
  useEffect(() => {
    const next: typeof rows = {};
    (records.data ?? []).forEach(r => { next[r.student_id] = { status:r.status as AttendanceStatus, remarks:r.remarks }; });
    setRows(next);
  }, [records.data, date]);
  const cohortKey = (s: { level:string; class:string|null; stream:string|null }) => `${s.level}|${s.class ?? ''}|${s.stream ?? ''}`;
  const cohorts = useMemo(() => [...new Set((directory.data?.students ?? []).map(cohortKey))].sort(), [directory.data]);
  const students = (directory.data?.students ?? []).filter(s => (cohort==='all' || cohortKey(s)===cohort) && `${s.full_name} ${s.admission_number}`.toLowerCase().includes(search.toLowerCase()));
  const summary = attendanceSummary(students.flatMap(s => rows[s.id] ? [rows[s.id]] : []));
  const save = async () => {
    if (!user || !date) return;
    setSaving(true);
    try {
      const payload = students.filter(s => rows[s.id]).map(s => ({ student_id:s.id, attendance_date:date, ...rows[s.id], recorded_by:user.id, updated_at:new Date().toISOString() }));
      if (!payload.length) throw new Error('Choose attendance statuses before saving.');
      for (let i=0;i<payload.length;i+=50) {
        const { error } = await supabase.from('attendance_records').upsert(payload.slice(i,i+50), { onConflict:'student_id,attendance_date' });
        if (error) throw error;
      }
      await records.refetch();
      toast({ title:'Attendance saved', description:`${payload.length} student records saved.` });
    } catch(error) { toast({ variant:'destructive', title:'Could not save attendance', description:error instanceof Error ? error.message : 'Please retry.' }); }
    finally { setSaving(false); }
  };
  return <PortalShell title="Attendance" subtitle={date}>
    <div className="space-y-6">
      <LoadError error={directory.error || records.error} retry={()=>{directory.refetch();records.refetch();}} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Students in view" value={students.length} icon={Users}/><Metric label="Present" value={summary.present} icon={CalendarCheck}/><Metric label="Absent" value={summary.absent} icon={UserX}/><Metric label="Late" value={summary.late} icon={Clock}/></div>
      <div className="grid gap-4 sm:grid-cols-3 school-filters"><div><label htmlFor="attendance-date" className="text-xs font-bold text-muted-foreground">Date</label><Input id="attendance-date" type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-1.5 h-11"/></div><Choice label="Class & stream" value={cohort} onChange={setCohort} options={[{value:'all',label:'All accessible classes'},...cohorts.map(c=>({value:c,label:c.split('|').join(' · ')}))]}/><div><label htmlFor="attendance-search" className="text-xs font-bold text-muted-foreground">Find student</label><Input id="attendance-search" placeholder="Name or admission number" value={search} onChange={e=>setSearch(e.target.value)} className="mt-1.5 h-11"/></div></div>
      <Section title="Daily roll call" action={editable && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!students.length || saving || records.isFetching} onClick={()=>setRows(prev=>({...prev,...Object.fromEntries(students.map(s=>[s.id,{status:'present' as AttendanceStatus,remarks:prev[s.id]?.remarks ?? ''}]))}))}><CheckCheck className="h-4 w-4 mr-2"/>Mark all present</Button><Button onClick={save} disabled={saving || records.isFetching || !students.length}><Save className="h-4 w-4 mr-2"/>{saving?'Saving…':'Save attendance'}</Button></div>}>
        {directory.isLoading || records.isFetching ? <Skeleton className="h-56"/> : !students.length ? <EmptyState>No students match this class or search.</EmptyState> : <div className="overflow-x-auto"><table className="school-table"><thead><tr><th>Student</th><th>Class / stream</th><th>Status</th><th>Remarks</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td><p className="font-bold">{s.full_name}</p><span className="text-xs text-muted-foreground">{s.admission_number}</span></td><td>{s.class} {s.stream}</td><td className="min-w-40">{editable ? <Choice label={`Attendance for ${s.full_name}`} value={rows[s.id]?.status ?? ''} onChange={v=>setRows({...rows,[s.id]:{status:v as AttendanceStatus,remarks:rows[s.id]?.remarks ?? ''}})} options={ATTENDANCE_STATUSES.map(v=>({value:v,label:v[0].toUpperCase()+v.slice(1)}))}/> : rows[s.id]?.status ?? 'Not recorded'}</td><td className="min-w-48">{editable ? <Input aria-label={`Remarks for ${s.full_name}`} value={rows[s.id]?.remarks ?? ''} maxLength={500} disabled={!rows[s.id]} onChange={e=>setRows({...rows,[s.id]:{...rows[s.id],remarks:e.target.value}})}/> : rows[s.id]?.remarks || '—'}</td></tr>)}</tbody></table></div>}
      </Section>
    </div>
  </PortalShell>;
}