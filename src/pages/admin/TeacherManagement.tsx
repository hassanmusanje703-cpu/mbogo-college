import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  classesForLevel, levelLabel, streamsForLevel, subjectsForLevel, type EducationLevel,
} from '@/lib/grading';
import { ArrowLeft, KeyRound, Loader2, Trash2, UserPlus, Users } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

interface Teacher {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  level: string;
  classes: string[];
  streams: string[];
  subjects: string[];
}


async function functionError(error: any): Promise<string> {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return body.error;
  } catch { /* ignore */ }
  return error?.message || 'Please try again.';
}

export default function TeacherManagement() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    level: 'O' as EducationLevel,
    classes: [] as string[],
    streams: [] as string[],
    subjects: [] as string[],
  });
  const [resetFor, setResetFor] = useState<Teacher | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  useEffect(() => { fetchTeachers(); }, []);


  const fetchTeachers = async () => {
    try {
      const [teacherRes, subjectRes] = await Promise.all([
        supabase.from('teachers').select('id, user_id, full_name, email, level, classes, streams').order('full_name'),
        supabase.from('teacher_subjects').select('user_id, subject_name'),
      ]);
      if (teacherRes.error) throw teacherRes.error;
      const bySubject = new Map<string, string[]>();
      (subjectRes.data || []).forEach((s) => {
        bySubject.set(s.user_id, [...(bySubject.get(s.user_id) || []), s.subject_name]);
      });
      setTeachers((teacherRes.data || []).map((t) => ({ ...t, subjects: bySubject.get(t.user_id) || [] })));
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const toggleIn = (key: 'subjects' | 'classes' | 'streams', value: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter((v) => v !== value) : [...prev[key], value],
    }));
  };

  const setLevel = (level: EducationLevel) => {
    setForm((prev) => ({ ...prev, level, classes: [], streams: [], subjects: [] }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.fullName || !form.email || form.password.length < 8 ||
      form.subjects.length === 0 || form.classes.length === 0 || form.streams.length === 0
    ) {
      toast({
        variant: 'destructive',
        title: 'Missing details',
        description: 'Name, email, a password of 8+ characters, at least one class, one stream and one subject are required.',
      });
      return;
    }
    setCreating(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-teacher', { body: form });
      if (error) throw new Error(await functionError(error));
      if ((data as any)?.error) throw new Error((data as any).error);
      toast({ title: 'Teacher created', description: `${form.fullName} can now sign in and upload marks.` });
      setForm({ fullName: '', email: '', password: '', level: 'O', classes: [], streams: [], subjects: [] });
      fetchTeachers();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Could not create teacher', description: error.message });
    } finally {
      setCreating(false);
    }
  };


  const handleReset = async () => {
    if (!resetFor || newPassword.length < 8) {
      toast({ variant: 'destructive', title: 'Invalid password', description: 'Use at least 8 characters.' });
      return;
    }
    setResetting(true);
    try {
      const { data, error } = await supabase.functions.invoke('reset-student-password', {
        body: { userId: resetFor.user_id, newPassword },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast({ title: 'Password updated', description: `${resetFor.full_name} can sign in with the new password.` });
      setResetFor(null);
      setNewPassword('');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setResetting(false);
    }
  };

  const handleDelete = async (teacher: Teacher) => {
    if (!confirm(`Remove ${teacher.full_name}? They will no longer be able to upload marks.`)) return;
    const { error } = await supabase.from('teachers').delete().eq('id', teacher.id);
    if (error) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
      return;
    }
    await supabase.from('teacher_subjects').delete().eq('user_id', teacher.user_id);
    await supabase.from('user_roles').delete().eq('user_id', teacher.user_id);
    toast({ title: 'Teacher removed' });
    fetchTeachers();
  };

  return (
    <PortalShell title="Teacher Accounts" subtitle="One login per teacher, locked to their subject" backTo="/admin"><div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" /> Add teacher
            </CardTitle>
            <CardDescription>They will only be able to upload the subjects you tick.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" className="min-h-11" value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" className="min-h-11" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="text" className="min-h-11" value={form.password}
                  placeholder="At least 8 characters"
                  onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Section</Label>
                <RadioGroup
                  value={form.level}
                  onValueChange={(v) => setLevel(v as EducationLevel)}
                  className="grid grid-cols-2 gap-2"
                >
                  {(['O', 'A'] as EducationLevel[]).map((lv) => (
                    <label key={lv} htmlFor={`t-level-${lv}`} className="flex items-center gap-2 rounded-md border p-2.5 cursor-pointer">
                      <RadioGroupItem value={lv} id={`t-level-${lv}`} />
                      <span className="text-sm">{levelLabel(lv)}</span>
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <div className="space-y-2">
                <Label>Class(es)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {classesForLevel(form.level).map((cls) => (
                    <label key={cls} className="flex items-center gap-3 rounded-md border p-2.5 cursor-pointer">
                      <Checkbox checked={form.classes.includes(cls)} onCheckedChange={() => toggleIn('classes', cls)} />
                      <span className="text-sm">{cls}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Stream(s)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {streamsForLevel(form.level).map((stream) => (
                    <label key={stream} className="flex items-center gap-3 rounded-md border p-2.5 cursor-pointer">
                      <Checkbox checked={form.streams.includes(stream)} onCheckedChange={() => toggleIn('streams', stream)} />
                      <span className="text-sm">{stream}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Subject(s)</Label>
                <div className="grid grid-cols-1 gap-2">
                  {subjectsForLevel(form.level).map((subject) => (
                    <label key={subject} className="flex items-center gap-3 rounded-md border p-2.5 cursor-pointer">
                      <Checkbox
                        checked={form.subjects.includes(subject)}
                        onCheckedChange={() => toggleIn('subjects', subject)}
                      />
                      <span className="text-sm">{subject}</span>
                    </label>
                  ))}
                </div>
              </div>

              <Button type="submit" disabled={creating} className="w-full gradient-primary shadow-button min-h-11">
                {creating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
                Create teacher account
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Teachers ({teachers.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-muted-foreground">Loading…</p>
            ) : teachers.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">No teacher accounts yet.</p>
            ) : (
              teachers.map((teacher) => (
                <div key={teacher.id} className="flex flex-col sm:flex-row sm:items-center gap-3 border rounded-lg p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{teacher.full_name}</p>
                    <p className="text-sm text-muted-foreground truncate">{teacher.email}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge>{levelLabel((teacher.level as EducationLevel) || 'O')}</Badge>
                      {(teacher.classes || []).map((c) => <Badge key={c} variant="outline">{c}</Badge>)}
                      {(teacher.streams || []).map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
                      {teacher.subjects.length
                        ? teacher.subjects.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)
                        : <Badge variant="outline">No subject assigned</Badge>}
                    </div>

                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="min-h-11" onClick={() => setResetFor(teacher)}>
                      <KeyRound className="h-4 w-4 mr-2" /> Password
                    </Button>
                    <Button variant="outline" className="min-h-11 text-destructive" onClick={() => handleDelete(teacher)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!resetFor} onOpenChange={(open) => { if (!open) { setResetFor(null); setNewPassword(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set a new password</DialogTitle>
            <DialogDescription>{resetFor?.full_name} will use this password to sign in.</DialogDescription>
          </DialogHeader>
          <Input
            type="text"
            className="min-h-11"
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetFor(null)}>Cancel</Button>
            <Button onClick={handleReset} disabled={resetting} className="gradient-primary">
              {resetting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Update password
            </Button>
          </DialogFooter>
        </DialogContent>

      </Dialog>
    </PortalShell>
  );
}
