import { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, GraduationCap, Loader2, Upload, User } from 'lucide-react';
import { z } from 'zod';
import { EducationLevel, gradingLegend, subjectsForLevel, classesForLevel, streamsForLevel } from '@/lib/grading';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PortalShell } from '@/components/PortalShell';

const studentSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  class: z.string().optional(),
  admissionNumber: z.string().optional(),
});


async function functionError(error: any): Promise<string> {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return body.error;
  } catch { /* ignore */ }
  return error?.message || 'Please try again.';
}

export default function AddStudent() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [level, setLevel] = useState<EducationLevel>('O');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    class: '',
    stream: '',
    admissionNumber: '',
  });

  const toggleSubject = (subject: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ variant: 'destructive', title: 'Invalid File', description: 'Please select an image file' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ variant: 'destructive', title: 'File Too Large', description: 'Image size must be less than 5MB' });
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPhotoPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = studentSchema.safeParse(formData);
    if (!validation.success) {
      toast({ variant: 'destructive', title: 'Validation Error', description: validation.error.errors[0].message });
      return;
    }

    if (!formData.class || !formData.stream) {
      toast({ variant: 'destructive', title: 'Class & Stream Required', description: 'Please select the student\'s class and stream.' });
      return;
    }

    if (selectedSubjects.length === 0) {
      toast({ variant: 'destructive', title: 'No Subjects', description: 'Please select at least one subject for the student.' });
      return;
    }

    try {
      setIsLoading(true);

      // Create student via edge function (doesn't log out admin)
      const { data, error } = await supabase.functions.invoke('create-student', {
        body: {
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName,
          className: formData.class || null,
          stream: formData.stream || null,
          admissionNumber: formData.admissionNumber || null,
          level,
          subjects: selectedSubjects,
        },
      });

      if (error) throw new Error(await functionError(error));
      if (data?.error) throw new Error(data.error);

      const userId = data.userId;

      // Upload photo if provided
      if (photoFile && userId) {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `${userId}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('student-photos')
          .upload(fileName, photoFile, { upsert: true });

        if (!uploadError) {
          // Store the file path, not a public URL (bucket is private)
          await supabase.from('profiles').update({ photo_url: fileName }).eq('user_id', userId);
        }
      }

      toast({
        title: 'Student Created',
        description: `${formData.fullName} has been added successfully.`,
      });

      navigate('/admin/students');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PortalShell title="Add New Student" subtitle="Create a student account" backTo="/admin/students"><div className="max-w-2xl">
        <Card className="animate-slide-up">
          <CardHeader>
            <CardTitle>Student Information</CardTitle>
            <CardDescription>Enter the details for the new student.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Photo Upload */}
              <div className="flex flex-col items-center gap-4">
                <div
                  className="relative w-32 h-32 rounded-full border-4 border-primary/20 overflow-hidden bg-muted cursor-pointer hover:border-primary/40 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                      <User className="h-12 w-12 mb-1" />
                      <span className="text-xs">Add Photo</span>
                    </div>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Photo
                </Button>
              </div>

              {/* Section / Level */}
              <div className="space-y-3 rounded-lg border p-4">
                <Label className="text-base font-semibold">Section *</Label>
                <p className="text-sm text-muted-foreground">
                  Choose whether this student is in the O' Level or A' Level section. Results are graded differently for each.
                </p>
                <RadioGroup
                  value={level}
                  onValueChange={(v) => {
                    setLevel(v as EducationLevel);
                    setSelectedSubjects([]);
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <label htmlFor="level-o" className="flex items-center gap-3 rounded-md border p-3 cursor-pointer">
                    <RadioGroupItem value="O" id="level-o" />
                    <span className="text-sm font-medium">O' Level (S1 - S4)</span>
                  </label>
                  <label htmlFor="level-a" className="flex items-center gap-3 rounded-md border p-3 cursor-pointer">
                    <RadioGroupItem value="A" id="level-a" />
                    <span className="text-sm font-medium">A' Level (S5 - S6)</span>
                  </label>
                </RadioGroup>
                <p className="text-xs text-muted-foreground">{gradingLegend(level)}</p>
              </div>

              {/* Form Fields */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input id="fullName" placeholder="Enter student's full name" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" placeholder="student@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Initial Password *</Label>
                  <Input id="password" type="password" placeholder="Min 8 characters" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="class">Class *</Label>
                  <Select value={formData.class} onValueChange={(v) => setFormData({ ...formData, class: v })}>
                    <SelectTrigger id="class" className="min-h-11"><SelectValue placeholder="Select class" /></SelectTrigger>
                    <SelectContent>
                      {classesForLevel(level).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stream">Stream *</Label>
                  <Select value={formData.stream} onValueChange={(v) => setFormData({ ...formData, stream: v })}>
                    <SelectTrigger id="stream" className="min-h-11"><SelectValue placeholder="Select stream" /></SelectTrigger>
                    <SelectContent>
                      {streamsForLevel(level).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="admissionNumber">Admission Number</Label>
                  <Input id="admissionNumber" placeholder="e.g., 2024/001" value={formData.admissionNumber} onChange={(e) => setFormData({ ...formData, admissionNumber: e.target.value })} />
                </div>
              </div>

              {/* Subject Selection */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Subjects *</Label>
                <p className="text-sm text-muted-foreground">
                  Register the subjects this {level === 'A' ? "A' Level" : "O' Level"} student takes — only these appear on the report.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {subjectsForLevel(level).map((subject) => (
                    <div key={subject} className="flex items-center space-x-2">
                      <Checkbox
                        id={`subject-${subject}`}
                        checked={selectedSubjects.includes(subject)}
                        onCheckedChange={() => toggleSubject(subject)}
                      />
                      <label htmlFor={`subject-${subject}`} className="text-sm font-medium leading-none cursor-pointer">
                        {subject}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button type="button" variant="outline" onClick={() => navigate('/admin/students')} disabled={isLoading}>
                  Cancel
                </Button>
                <Button type="submit" className="gradient-primary shadow-button flex-1" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Creating...
                    </>
                  ) : (
                    'Create Student'
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
