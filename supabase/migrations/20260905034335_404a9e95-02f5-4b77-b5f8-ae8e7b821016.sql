ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS stream text;

CREATE OR REPLACE FUNCTION public.save_subject_mark(_student_id uuid, _academic_year_id uuid, _term text, _subject text, _mark integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  caller uuid := auth.uid();
  is_admin boolean;
  teacher_level text;
  teacher_classes text[];
  teacher_streams text[];
  student_level text;
  student_class text;
  student_stream text;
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

  IF NOT is_admin THEN
    SELECT t.level, t.classes, t.streams INTO teacher_level, teacher_classes, teacher_streams
      FROM public.teachers t WHERE t.user_id = caller;
    SELECT p.level, p.class, p.stream INTO student_level, student_class, student_stream
      FROM public.profiles p WHERE p.id = _student_id;
    IF student_level IS NULL THEN RAISE EXCEPTION 'The selected student does not exist.'; END IF;
    IF teacher_level IS NULL THEN RAISE EXCEPTION 'No teacher record found for your account.'; END IF;

    IF teacher_level IS DISTINCT FROM COALESCE(student_level, 'O') THEN
      IF teacher_level = 'A' THEN
        RAISE EXCEPTION 'You are registered for A'' Level and cannot upload marks for O'' Level students.';
      ELSE
        RAISE EXCEPTION 'You are registered for O'' Level and cannot upload marks for A'' Level students.';
      END IF;
    END IF;

    IF teacher_classes IS NOT NULL AND cardinality(teacher_classes) > 0 THEN
      IF student_class IS NULL OR NOT (student_class = ANY(teacher_classes)) THEN
        RAISE EXCEPTION 'You are not registered to teach this student''s class.';
      END IF;
    END IF;

    IF teacher_streams IS NOT NULL AND cardinality(teacher_streams) > 0 THEN
      IF student_stream IS NULL OR NOT (student_stream = ANY(teacher_streams)) THEN
        RAISE EXCEPTION 'You are not registered to teach this student''s stream.';
      END IF;
    END IF;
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
$function$;

REVOKE EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) TO authenticated;