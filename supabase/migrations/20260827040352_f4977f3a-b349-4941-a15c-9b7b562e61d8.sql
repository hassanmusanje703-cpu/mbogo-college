-- Normalize existing identity data before enforcing uniqueness.
UPDATE public.profiles
SET email = lower(btrim(email)),
    admission_number = CASE
      WHEN admission_number IS NULL OR btrim(admission_number) = ''
        THEN 'LEGACY-' || upper(substr(replace(id::text, '-', ''), 1, 10))
      ELSE upper(btrim(admission_number))
    END,
    full_name = regexp_replace(btrim(full_name), '\s+', ' ', 'g'),
    class = NULLIF(upper(btrim(class)), '');

ALTER TABLE public.profiles
  ALTER COLUMN admission_number SET NOT NULL;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_level_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_level_check CHECK (level IN ('O', 'A'));

CREATE UNIQUE INDEX IF NOT EXISTS profiles_email_normalized_key
  ON public.profiles (lower(btrim(email)));
CREATE UNIQUE INDEX IF NOT EXISTS profiles_admission_number_normalized_key
  ON public.profiles (upper(btrim(admission_number)));

ALTER TABLE public.academic_years
  DROP CONSTRAINT IF EXISTS academic_years_date_order_check;
ALTER TABLE public.academic_years
  ADD CONSTRAINT academic_years_date_order_check CHECK (start_date <= end_date);
CREATE UNIQUE INDEX IF NOT EXISTS academic_years_one_current_key
  ON public.academic_years (is_current) WHERE is_current;

ALTER TABLE public.student_subjects
  DROP CONSTRAINT IF EXISTS student_subjects_subject_name_check;
ALTER TABLE public.student_subjects
  ADD CONSTRAINT student_subjects_subject_name_check CHECK (
    subject_name IN ('Mathematics','English','Biology','Physics','Chemistry','Physical Education','IRE','History','Geography')
  );
CREATE UNIQUE INDEX IF NOT EXISTS student_subjects_profile_subject_key
  ON public.student_subjects (profile_id, subject_name);

ALTER TABLE public.results
  ADD COLUMN IF NOT EXISTS average numeric(5,2);
ALTER TABLE public.results
  DROP CONSTRAINT IF EXISTS results_term_check;
ALTER TABLE public.results
  ADD CONSTRAINT results_term_check CHECK (term IN ('Term 1','Term 2','Term 3'));

CREATE OR REPLACE FUNCTION public.validate_and_calculate_result()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  student_level text;
  assigned_subjects text[];
  subject_total integer := 0;
  subject_count integer := 0;
  total_points integer := 0;
  avg_marks numeric := 0;
BEGIN
  SELECT p.level,
         COALESCE(array_agg(ss.subject_name) FILTER (WHERE ss.subject_name IS NOT NULL), ARRAY[]::text[])
    INTO student_level, assigned_subjects
  FROM public.profiles p
  LEFT JOIN public.student_subjects ss ON ss.profile_id = p.id
  WHERE p.id = NEW.student_id
  GROUP BY p.level;

  IF student_level IS NULL THEN
    RAISE EXCEPTION 'The selected student does not exist.';
  END IF;
  IF cardinality(assigned_subjects) = 0 THEN
    RAISE EXCEPTION 'Assign at least one subject to the student before uploading results.';
  END IF;

  IF NEW.math IS NOT NULL AND NOT ('Mathematics' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'Mathematics is not assigned to this student.'; END IF;
  IF NEW.english IS NOT NULL AND NOT ('English' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'English is not assigned to this student.'; END IF;
  IF NEW.biology IS NOT NULL AND NOT ('Biology' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'Biology is not assigned to this student.'; END IF;
  IF NEW.physics IS NOT NULL AND NOT ('Physics' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'Physics is not assigned to this student.'; END IF;
  IF NEW.chemistry IS NOT NULL AND NOT ('Chemistry' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'Chemistry is not assigned to this student.'; END IF;
  IF NEW.physical_education IS NOT NULL AND NOT ('Physical Education' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'Physical Education is not assigned to this student.'; END IF;
  IF NEW.ire IS NOT NULL AND NOT ('IRE' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'IRE is not assigned to this student.'; END IF;
  IF NEW.history IS NOT NULL AND NOT ('History' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'History is not assigned to this student.'; END IF;
  IF NEW.geography IS NOT NULL AND NOT ('Geography' = ANY(assigned_subjects)) THEN RAISE EXCEPTION 'Geography is not assigned to this student.'; END IF;

  subject_total := COALESCE(NEW.math,0)+COALESCE(NEW.english,0)+COALESCE(NEW.biology,0)+COALESCE(NEW.physics,0)+COALESCE(NEW.chemistry,0)+COALESCE(NEW.physical_education,0)+COALESCE(NEW.ire,0)+COALESCE(NEW.history,0)+COALESCE(NEW.geography,0);

  IF NEW.math IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.math); END IF;
  IF NEW.english IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.english); END IF;
  IF NEW.biology IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.biology); END IF;
  IF NEW.physics IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.physics); END IF;
  IF NEW.chemistry IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.chemistry); END IF;
  IF NEW.physical_education IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.physical_education); END IF;
  IF NEW.ire IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.ire); END IF;
  IF NEW.history IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.history); END IF;
  IF NEW.geography IS NOT NULL THEN subject_count := subject_count+1; total_points := total_points+public.marks_to_points(NEW.geography); END IF;

  IF subject_count = 0 THEN
    RAISE EXCEPTION 'Enter a mark for at least one assigned subject.';
  END IF;

  avg_marks := subject_total::numeric / subject_count;
  NEW.total := subject_total;
  NEW.average := round(avg_marks, 2);
  IF student_level = 'A' THEN
    NEW.points := total_points;
    NEW.grade := public.marks_to_grade_alevel(round(avg_marks)::integer);
  ELSE
    NEW.points := NULL;
    NEW.grade := public.marks_to_grade_olevel(round(avg_marks)::integer);
  END IF;
  NEW.expires_at := CASE
    WHEN TG_OP = 'INSERT' THEN COALESCE(NEW.expires_at, now() + interval '24 hours')
    WHEN ROW(NEW.math,NEW.english,NEW.biology,NEW.physics,NEW.chemistry,NEW.physical_education,NEW.ire,NEW.history,NEW.geography)
       IS DISTINCT FROM ROW(OLD.math,OLD.english,OLD.biology,OLD.physics,OLD.chemistry,OLD.physical_education,OLD.ire,OLD.history,OLD.geography)
      THEN now() + interval '24 hours'
    ELSE NEW.expires_at
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS calculate_result_totals_trigger ON public.results;
CREATE TRIGGER calculate_result_totals_trigger
BEFORE INSERT OR UPDATE OF student_id, math, english, biology, physics, chemistry, physical_education, ire, history, geography
ON public.results FOR EACH ROW EXECUTE FUNCTION public.validate_and_calculate_result();

CREATE OR REPLACE FUNCTION public.recalculate_positions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_year uuid;
  target_term text;
  target_class text;
  target_level text;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NULL; END IF;

  target_year := COALESCE(NEW.academic_year_id, OLD.academic_year_id);
  target_term := COALESCE(NEW.term, OLD.term);
  SELECT p.class, p.level INTO target_class, target_level
  FROM public.profiles p WHERE p.id = COALESCE(NEW.student_id, OLD.student_id);

  WITH ranked AS (
    SELECT r.id,
           dense_rank() OVER (ORDER BY r.average DESC, r.total DESC) AS pos
    FROM public.results r
    JOIN public.profiles p ON p.id = r.student_id
    WHERE r.academic_year_id = target_year
      AND r.term = target_term
      AND p.level = target_level
      AND p.class IS NOT DISTINCT FROM target_class
  )
  UPDATE public.results r
  SET position = ranked.pos
  FROM ranked
  WHERE r.id = ranked.id AND r.position IS DISTINCT FROM ranked.pos;

  IF TG_OP = 'UPDATE' AND (OLD.academic_year_id, OLD.term, OLD.student_id) IS DISTINCT FROM (NEW.academic_year_id, NEW.term, NEW.student_id) THEN
    WITH old_profile AS (
      SELECT class, level FROM public.profiles WHERE id = OLD.student_id
    ), ranked AS (
      SELECT r.id,
             dense_rank() OVER (ORDER BY r.average DESC, r.total DESC) AS pos
      FROM public.results r
      JOIN public.profiles p ON p.id = r.student_id
      CROSS JOIN old_profile op
      WHERE r.academic_year_id = OLD.academic_year_id
        AND r.term = OLD.term
        AND p.level = op.level
        AND p.class IS NOT DISTINCT FROM op.class
    )
    UPDATE public.results r SET position = ranked.pos FROM ranked
    WHERE r.id = ranked.id AND r.position IS DISTINCT FROM ranked.pos;
  END IF;

  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.recalculate_positions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recalculate_positions() TO service_role;

DROP TRIGGER IF EXISTS recalculate_positions_trigger ON public.results;
CREATE TRIGGER recalculate_positions_trigger
AFTER INSERT OR UPDATE OF student_id, academic_year_id, term, total, average OR DELETE
ON public.results FOR EACH ROW EXECUTE FUNCTION public.recalculate_positions();

CREATE OR REPLACE FUNCTION public.clear_removed_subject_marks()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.results SET
    math = CASE WHEN OLD.subject_name = 'Mathematics' THEN NULL ELSE math END,
    english = CASE WHEN OLD.subject_name = 'English' THEN NULL ELSE english END,
    biology = CASE WHEN OLD.subject_name = 'Biology' THEN NULL ELSE biology END,
    physics = CASE WHEN OLD.subject_name = 'Physics' THEN NULL ELSE physics END,
    chemistry = CASE WHEN OLD.subject_name = 'Chemistry' THEN NULL ELSE chemistry END,
    physical_education = CASE WHEN OLD.subject_name = 'Physical Education' THEN NULL ELSE physical_education END,
    ire = CASE WHEN OLD.subject_name = 'IRE' THEN NULL ELSE ire END,
    history = CASE WHEN OLD.subject_name = 'History' THEN NULL ELSE history END,
    geography = CASE WHEN OLD.subject_name = 'Geography' THEN NULL ELSE geography END
  WHERE student_id = OLD.profile_id;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.clear_removed_subject_marks() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clear_removed_subject_marks() TO service_role;
DROP TRIGGER IF EXISTS clear_removed_subject_marks_trigger ON public.student_subjects;
CREATE TRIGGER clear_removed_subject_marks_trigger
AFTER DELETE ON public.student_subjects FOR EACH ROW EXECUTE FUNCTION public.clear_removed_subject_marks();

CREATE OR REPLACE FUNCTION public.audit_result_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs(user_id, action, table_name, record_id, old_data, new_data)
  VALUES (auth.uid(), TG_OP, 'results', COALESCE(NEW.id, OLD.id),
          CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) ELSE NULL END,
          CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) ELSE NULL END);
  RETURN COALESCE(NEW, OLD);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.audit_result_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.audit_result_change() TO service_role;
DROP TRIGGER IF EXISTS audit_result_changes_trigger ON public.results;
CREATE TRIGGER audit_result_changes_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.results FOR EACH ROW EXECUTE FUNCTION public.audit_result_change();

DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "System can insert audit logs" ON public.audit_logs;
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;

DROP POLICY IF EXISTS "Students can view their own results" ON public.results;
CREATE POLICY "Students can view their own published results"
ON public.results FOR SELECT TO authenticated
USING (student_id = public.get_user_profile_id(auth.uid()) AND expires_at >= now());

-- Expiry now controls publication visibility only; archived rows remain stored.
COMMENT ON COLUMN public.results.expires_at IS 'Student publication deadline. Expired rows remain archived and visible to administrators.';