import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { updatePassword } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, GraduationCap, Plus, Loader2, Calendar, BookOpen, Trash2, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import { PortalShell } from '@/components/PortalShell';

interface AcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

interface Subject {
  id: string;
  name: string;
  code: string;
  max_marks: number;
}

export default function AdminSettings() {
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const currentYear = new Date().getFullYear();
  const [yearForm, setYearForm] = useState({ name: currentYear.toString(), start_date: `${currentYear}-01-01`, end_date: `${currentYear}-12-31` });
  const [yearDialogOpen, setYearDialogOpen] = useState(false);

  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', max_marks: '100' });
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [yearsRes, subjectsRes] = await Promise.all([
        supabase.from('academic_years').select('*').order('start_date', { ascending: false }),
        supabase.from('subjects').select('*').order('name'),
      ]);
      if (yearsRes.error) throw yearsRes.error;
      if (subjectsRes.error) throw subjectsRes.error;
      setYears(yearsRes.data || []);
      setSubjects(subjectsRes.data || []);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAddYear = async () => {
    if (!yearForm.name || !yearForm.start_date || !yearForm.end_date) {
      toast({ variant: 'destructive', title: 'Error', description: 'All fields are required.' });
      return;
    }
    try {
      setSaving(true);
      const { error } = await supabase.from('academic_years').insert({
        name: yearForm.name,
        start_date: yearForm.start_date,
        end_date: yearForm.end_date,
      });
      if (error) throw error;
      toast({ title: 'Academic Year Added' });
      setYearForm({ name: '', start_date: '', end_date: '' });
      setYearDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSetCurrent = async (yearId: string) => {
    try {
      // Unset all current
      await supabase.from('academic_years').update({ is_current: false }).neq('id', '');
      // Set selected as current
      const { error } = await supabase.from('academic_years').update({ is_current: true }).eq('id', yearId);
      if (error) throw error;
      toast({ title: 'Current Year Updated' });
      fetchData();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const handleAddSubject = async () => {
    if (!subjectForm.name || !subjectForm.code) {
      toast({ variant: 'destructive', title: 'Error', description: 'Name and code are required.' });
      return;
    }
    try {
      setSaving(true);
      const { error } = await supabase.from('subjects').insert({
        name: subjectForm.name,
        code: subjectForm.code,
        max_marks: parseInt(subjectForm.max_marks) || 100,
      });
      if (error) throw error;
      toast({ title: 'Subject Added' });
      setSubjectForm({ name: '', code: '', max_marks: '100' });
      setSubjectDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubject = async (id: string) => {
    try {
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Subject Deleted' });
      fetchData();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast({ variant: 'destructive', title: 'Error', description: 'Both fields are required.' });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast({ variant: 'destructive', title: 'Error', description: 'Password must be at least 8 characters.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({ variant: 'destructive', title: 'Error', description: 'Passwords do not match.' });
      return;
    }
    try {
      setChangingPassword(true);
      await updatePassword(passwordForm.newPassword);
      toast({ title: 'Password Updated', description: 'Your password has been changed successfully.' });
      setPasswordForm({ newPassword: '', confirmPassword: '' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <PortalShell title="Settings" subtitle="Academic years & subjects" backTo="/admin"><div className="space-y-8">
        {loading ? (
          <div className="space-y-6"><Skeleton className="h-64 w-full" /><Skeleton className="h-64 w-full" /></div>
        ) : (
          <>
            {/* Academic Years */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5" /> Academic Years</CardTitle>
                    <CardDescription>Manage academic year periods</CardDescription>
                  </div>
                  <Dialog open={yearDialogOpen} onOpenChange={setYearDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="gradient-primary"><Plus className="h-4 w-4 mr-2" />Add Year</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Academic Year</DialogTitle>
                        <DialogDescription>Create a new academic year period.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2"><Label>Name (e.g. 2025)</Label><Input value={yearForm.name} onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={yearForm.start_date} onChange={(e) => setYearForm({ ...yearForm, start_date: e.target.value })} /></div>
                        <div className="space-y-2"><Label>End Date</Label><Input type="date" value={yearForm.end_date} onChange={(e) => setYearForm({ ...yearForm, end_date: e.target.value })} /></div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setYearDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleAddYear} disabled={saving}>
                          {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add Year
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {years.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No academic years configured.</p>
                  ) : (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Start</TableHead>
                            <TableHead>End</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {years.map((year) => (
                            <TableRow key={year.id}>
                              <TableCell className="font-medium">{year.name}</TableCell>
                              <TableCell>{year.start_date}</TableCell>
                              <TableCell>{year.end_date}</TableCell>
                              <TableCell>{year.is_current ? <Badge>Current</Badge> : <Badge variant="outline">Past</Badge>}</TableCell>
                              <TableCell className="text-right">
                                {!year.is_current && (
                                  <Button variant="outline" size="sm" onClick={() => handleSetCurrent(year.id)}>Set Current</Button>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Subjects */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5" /> Subjects</CardTitle>
                    <CardDescription>Manage subject configuration</CardDescription>
                  </div>
                  <Dialog open={subjectDialogOpen} onOpenChange={setSubjectDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="gradient-primary"><Plus className="h-4 w-4 mr-2" />Add Subject</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Subject</DialogTitle>
                        <DialogDescription>Add a new subject to the system.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2"><Label>Subject Name</Label><Input value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Code</Label><Input value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Max Marks</Label><Input type="number" value={subjectForm.max_marks} onChange={(e) => setSubjectForm({ ...subjectForm, max_marks: e.target.value })} /></div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setSubjectDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleAddSubject} disabled={saving}>
                          {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add Subject
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {subjects.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No subjects configured.</p>
                  ) : (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Code</TableHead>
                            <TableHead>Max Marks</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {subjects.map((subject) => (
                            <TableRow key={subject.id}>
                              <TableCell className="font-medium">{subject.name}</TableCell>
                              <TableCell>{subject.code}</TableCell>
                              <TableCell>{subject.max_marks}</TableCell>
                              <TableCell className="text-right">
                                <Button variant="outline" size="icon" className="text-destructive" onClick={() => handleDeleteSubject(subject.id)}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
            {/* Change Password */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Lock className="h-5 w-5" /> Change Password</CardTitle>
                  <CardDescription>Update your admin account password</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-w-md">
                    <div className="space-y-2">
                      <Label>New Password</Label>
                      <Input type="password" placeholder="Enter new password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Confirm Password</Label>
                      <Input type="password" placeholder="Confirm new password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} />
                    </div>
                    <Button onClick={handleChangePassword} disabled={changingPassword}>
                      {changingPassword && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Update Password
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </>
        )}
      </div>
    </PortalShell>
  );
}
