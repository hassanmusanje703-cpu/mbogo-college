ALTER TABLE public.results
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS published_at timestamp with time zone;

UPDATE public.results SET is_published = true, published_at = COALESCE(published_at, created_at) WHERE is_published = false;

DROP POLICY IF EXISTS "Students can view their own published results" ON public.results;
CREATE POLICY "Students can view their own published results"
ON public.results FOR SELECT TO authenticated
USING (
  student_id = public.get_user_profile_id(auth.uid())
  AND is_published = true
  AND expires_at >= now()
);