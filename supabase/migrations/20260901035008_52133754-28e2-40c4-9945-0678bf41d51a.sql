CREATE TABLE IF NOT EXISTS public.teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS teachers_email_key ON public.teachers (lower(btrim(email)));
GRANT SELECT ON public.teachers TO authenticated;
GRANT ALL ON public.teachers TO service_role;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage teachers" ON public.teachers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Teachers view their own record" ON public.teachers FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE TRIGGER update_teachers_updated_at BEFORE UPDATE ON public.teachers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.teacher_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_name text NOT NULL CHECK (subject_name IN ('Mathematics','English','Biology','Physics','Chemistry','Physical Education','IRE','History','Geography')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, subject_name)
);
GRANT SELECT ON public.teacher_subjects TO authenticated;
GRANT ALL ON public.teacher_subjects TO service_role;
ALTER TABLE public.teacher_subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage teacher subjects" ON public.teacher_subjects FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Teachers view their own subjects" ON public.teacher_subjects FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.teaches_subject(_user_id uuid, _subject text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.teacher_subjects WHERE user_id = _user_id AND subject_name = _subject)
$$;
REVOKE EXECUTE ON FUNCTION public.teaches_subject(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.teaches_subject(uuid, text) TO authenticated, service_role;

-- Teachers need read access to students, their subject assignments, periods and results.
CREATE POLICY "Teachers can view students" ON public.profiles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'teacher'));
CREATE POLICY "Teachers can view student subjects" ON public.student_subjects FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'teacher'));
CREATE POLICY "Teachers can view results" ON public.results FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'teacher'));

-- Single guarded write path: a teacher may only ever write their own subject column.
CREATE OR REPLACE FUNCTION public.save_subject_mark(
  _student_id uuid, _academic_year_id uuid, _term text, _subject text, _mark integer
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  caller uuid := auth.uid();
  is_admin boolean;
  result_id uuid;
BEGIN
  IF caller IS NULL THEN RAISE EXCEPTION 'You must be signed in.'; END IF;
  is_admin := public.has_role(caller, 'admin');
  IF NOT is_admin AND NOT public.teaches_subject(caller, _subject) THEN
    RAISE EXCEPTION 'You are not allowed to enter marks for %.', _subject;
  END IF;
  IF _term NOT IN ('Term 1','Term 2','Term 3') THEN RAISE EXCEPTION 'Invalid term.'; END IF;
  IF _mark IS NOT NULL AND (_mark < 0 OR _mark > 100) THEN RAISE EXCEPTION 'Marks must be between 0 and 100.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.academic_years WHERE id = _academic_year_id) THEN
    RAISE EXCEPTION 'Invalid academic year.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.student_subjects WHERE profile_id = _student_id AND subject_name = _subject) THEN
    RAISE EXCEPTION '% is not one of this student''s registered subjects.', _subject;
  END IF;

  SELECT id INTO result_id FROM public.results
   WHERE student_id = _student_id AND academic_year_id = _academic_year_id AND term = _term;

  IF result_id IS NULL THEN
    INSERT INTO public.results (student_id, academic_year_id, term, uploaded_by,
      math, english, biology, physics, chemistry, physical_education, ire, history, geography)
    VALUES (_student_id, _academic_year_id, _term, caller,
      CASE WHEN _subject='Mathematics' THEN _mark END,
      CASE WHEN _subject='English' THEN _mark END,
      CASE WHEN _subject='Biology' THEN _mark END,
      CASE WHEN _subject='Physics' THEN _mark END,
      CASE WHEN _subject='Chemistry' THEN _mark END,
      CASE WHEN _subject='Physical Education' THEN _mark END,
      CASE WHEN _subject='IRE' THEN _mark END,
      CASE WHEN _subject='History' THEN _mark END,
      CASE WHEN _subject='Geography' THEN _mark END)
    RETURNING id INTO result_id;
  ELSE
    UPDATE public.results SET
      math = CASE WHEN _subject='Mathematics' THEN _mark ELSE math END,
      english = CASE WHEN _subject='English' THEN _mark ELSE english END,
      biology = CASE WHEN _subject='Biology' THEN _mark ELSE biology END,
      physics = CASE WHEN _subject='Physics' THEN _mark ELSE physics END,
      chemistry = CASE WHEN _subject='Chemistry' THEN _mark ELSE chemistry END,
      physical_education = CASE WHEN _subject='Physical Education' THEN _mark ELSE physical_education END,
      ire = CASE WHEN _subject='IRE' THEN _mark ELSE ire END,
      history = CASE WHEN _subject='History' THEN _mark ELSE history END,
      geography = CASE WHEN _subject='Geography' THEN _mark ELSE geography END,
      uploaded_by = caller
    WHERE id = result_id;
  END IF;

  RETURN result_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) TO authenticated, service_role;