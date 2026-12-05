CREATE OR REPLACE FUNCTION public.teacher_can_access_student(_user_id uuid, _student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.teachers t
    JOIN public.profiles p ON p.id = _student_id
    WHERE t.user_id = _user_id
      AND t.level IS NOT DISTINCT FROM COALESCE(p.level, 'O')
      AND (
        t.classes IS NULL OR cardinality(t.classes) = 0
        OR (p.class IS NOT NULL AND p.class = ANY(t.classes))
      )
      AND (
        t.streams IS NULL OR cardinality(t.streams) = 0
        OR (p.stream IS NOT NULL AND p.stream = ANY(t.streams))
      )
  )
$$;

REVOKE ALL ON FUNCTION public.teacher_can_access_student(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.teacher_can_access_student(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS "Teachers can view students" ON public.profiles;
CREATE POLICY "Teachers can view assigned students"
ON public.profiles FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'teacher'::app_role) AND public.teacher_can_access_student(auth.uid(), id));

DROP POLICY IF EXISTS "Teachers can view results" ON public.results;
CREATE POLICY "Teachers can view assigned students results"
ON public.results FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'teacher'::app_role) AND public.teacher_can_access_student(auth.uid(), student_id));

DROP POLICY IF EXISTS "Teachers can view student subjects" ON public.student_subjects;
CREATE POLICY "Teachers can view assigned student subjects"
ON public.student_subjects FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'teacher'::app_role) AND public.teacher_can_access_student(auth.uid(), profile_id));

REVOKE ALL ON FUNCTION public.audit_result_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.clear_removed_subject_marks() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recalculate_positions() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_user_profile_id(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.teaches_subject(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_subject_mark(uuid, uuid, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_profile_id(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.teaches_subject(uuid, text) TO authenticated;