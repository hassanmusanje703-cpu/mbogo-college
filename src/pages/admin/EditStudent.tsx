import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from '@/hooks/use-toast';
import { EducationLevel, gradingLegend, subjectsForLevel, classesForLevel, streamsForLevel } from '@/lib/grading';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, GraduationCap, Loader2, Upload, User } from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

export default function EditStudent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [level, setLevel] = useState<EducationLevel>('O');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    class: '',
    stream: '',
    admissionNumber: '',
    userId: '',
  });

  useEffect(() => {
    fetchStudent();
  }, [id]);

  const fetchStudent = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      setFormData({
        fullName: data.full_name,
        email: data.email,
        class: data.class || '',
        stream: (data as any).stream || '',
        admissionNumber: data.admission_number || '',
        userId: data.user_id,
      });
      setLevel((data.level === 'A' ? 'A' : 'O') as EducationLevel);

      const { data: subjectRows } = await supabase
        .from('student_subjects')
        .select('subject_name')
        .eq('profile_id', id);
      setSelectedSubjects(subjectRows?.map((r) => r.subject_name) || []);
      // Resolve signed URL for photo preview
      if (data.photo_url) {
        if (data.photo_url.startsWith('http')) {
          setPhotoPreview(data.photo_url);
        } else {
          const { data: signed } = await supabase.storage
            .from('student-photos')
            .createSignedUrl(data.photo_url, 3600);
          if (signed?.signedUrl) setPhotoPreview(signed.signedUrl);
        }
      }
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
      navigate('/admin/students');
    } finally {
      setFetching(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ variant: 'destructive', title: 'File Too Large', description: 'Image must be less than 5MB' });
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPhotoPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email) {
      toast({ variant: 'destructive', title: 'Error', description: 'Name and email are required.' });
      return;
    }

    try {
      setIsLoading(true);

      let photoUrl: string | undefined;
      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `${formData.userId}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('student-photos')
          .upload(fileName, photoFile, { upsert: true });
        if (!uploadError) {
          // Store the file path, not a public URL (bucket is private)
          photoUrl = fileName;
        }
      }

      const updateData: Record<string, any> = {
        full_name: formData.fullName,
        email: formData.email,
        class: formData.class || null,
        stream: formData.stream || null,
        admission_number: formData.admissionNumber || null,
        level,
      };
      if (photoUrl) updateData.photo_url = photoUrl;

      const { error } = await supabase.from('profiles').update(updateData).eq('id', id);
      if (error) throw error;

      // Sync registered subjects
      await supabase.from('student_subjects').delete().eq('profile_id', id);
      if (selectedSubjects.length > 0) {
        await supabase
          .from('student_subjects')
          .insert(selectedSubjects.map((s) => ({ profile_id: id!, subject_name: s })));
      }

      toast({ title: 'Student Updated', description: `${formData.fullName} has been updated.` });
      navigate('/admin/students');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  if (fetching) {
    return (
      <PortalShell title="Edit Student" subtitle="Update student information" backTo="/admin/students"><div className="max-w-2xl"><Skeleton className="h-96 w-full" /></div>
      </PortalShell>
    );
  }

  return (
    <PortalShell title="Edit Student" subtitle="Update student information" backTo="/admin/students"><div className="max-w-2xl">
        <Card className="animate-slide-up">
          <CardHeader>
            <CardTitle>Student Information</CardTitle>
            <CardDescription>Update the student's details below.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex flex-col items-center gap-4">
                <div
                  className="relative w-32 h-32 rounded-full border-4 border-primary/20 overflow-hidden bg-muted cursor-pointer hover:border-primary/40 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                      <User className="h-12 w-12 mb-1" /><span className="text-xs">Add Photo</span>
                    </div>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-2" />Change Photo
                </Button>
              </div>

              <div className="space-y-3 rounded-lg border p-4">
                <Label className="text-base font-semibold">Section *</Label>
                <RadioGroup
                  value={level}
                  onValueChange={(v) => setLevel(v as EducationLevel)}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <label htmlFor="edit-level-o" className="flex items-center gap-3 rounded-md border p-3 cursor-pointer">
                    <RadioGroupItem value="O" id="edit-level-o" />
                    <span className="text-sm font-medium">O' Level (S1 - S4)</span>
                  </label>
                  <label htmlFor="edit-level-a" className="flex items-center gap-3 rounded-md border p-3 cursor-pointer">
                    <RadioGroupItem value="A" id="edit-level-a" />
                    <span className="text-sm font-medium">A' Level (S5 - S6)</span>
                  </label>
                </RadioGroup>
                <p className="text-xs text-muted-foreground">{gradingLegend(level)}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input id="fullName" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="class">Class</Label>
                  <Select value={formData.class} onValueChange={(v) => setFormData({ ...formData, class: v })}>
                    <SelectTrigger id="class" className="min-h-11"><SelectValue placeholder="Select class" /></SelectTrigger>
                    <SelectContent>
                      {classesForLevel(level).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stream">Stream</Label>
                  <Select value={formData.stream} onValueChange={(v) => setFormData({ ...formData, stream: v })}>
                    <SelectTrigger id="stream" className="min-h-11"><SelectValue placeholder="Select stream" /></SelectTrigger>
                    <SelectContent>
                      {streamsForLevel(level).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admissionNumber">Admission Number</Label>
                  <Input id="admissionNumber" value={formData.admissionNumber} onChange={(e) => setFormData({ ...formData, admissionNumber: e.target.value })} />
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-base font-semibold">Registered Subjects</Label>
                <p className="text-sm text-muted-foreground">Only these subjects appear on the student's report.</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {subjectsForLevel(level).map((subject) => (
                    <div key={subject} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-subject-${subject}`}
                        checked={selectedSubjects.includes(subject)}
                        onCheckedChange={() =>
                          setSelectedSubjects((prev) =>
                            prev.includes(subject) ? prev.filter((x) => x !== subject) : [...prev, subject]
                          )
                        }
                      />
                      <label htmlFor={`edit-subject-${subject}`} className="text-sm font-medium leading-none cursor-pointer">
                        {subject}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button type="button" variant="outline" onClick={() => navigate('/admin/students')} disabled={isLoading}>Cancel</Button>
                <Button type="submit" className="gradient-primary shadow-button flex-1" disabled={isLoading}>
                  {isLoading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving...</> : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
