
-- 1. Add expires_at to results with default 24 hours from creation
ALTER TABLE public.results ADD COLUMN expires_at timestamp with time zone DEFAULT (now() + interval '24 hours');

-- Update existing results to have an expires_at
UPDATE public.results SET expires_at = created_at + interval '24 hours' WHERE expires_at IS NULL;

-- 2. Create student_subjects junction table
CREATE TABLE public.student_subjects (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_name text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(profile_id, subject_name)
);

ALTER TABLE public.student_subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage student subjects"
ON public.student_subjects
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Students can view their own subjects"
ON public.student_subjects
FOR SELECT
USING (profile_id = get_user_profile_id(auth.uid()));
