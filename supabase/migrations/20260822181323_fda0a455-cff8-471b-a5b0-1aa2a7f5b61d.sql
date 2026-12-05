ALTER TABLE public.results ADD COLUMN IF NOT EXISTS points integer;

CREATE OR REPLACE FUNCTION public.marks_to_points(_marks integer)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN _marks IS NULL THEN 0
    WHEN _marks >= 80 THEN 5
    WHEN _marks >= 70 THEN 4
    WHEN _marks >= 60 THEN 3
    WHEN _marks >= 50 THEN 2
    ELSE 1
  END
$$;

CREATE OR REPLACE FUNCTION public.calculate_result_totals()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  subject_total integer;
  subject_count integer;
  total_points integer;
  avg_marks numeric;
  computed_grade text;
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  subject_total := COALESCE(NEW.math, 0) + COALESCE(NEW.english, 0) + COALESCE(NEW.biology, 0) +
                   COALESCE(NEW.physics, 0) + COALESCE(NEW.chemistry, 0) + COALESCE(NEW.physical_education, 0) +
                   COALESCE(NEW.ire, 0) + COALESCE(NEW.history, 0) + COALESCE(NEW.geography, 0);

  subject_count := 0;
  total_points := 0;
  IF NEW.math IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.math); END IF;
  IF NEW.english IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.english); END IF;
  IF NEW.biology IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.biology); END IF;
  IF NEW.physics IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.physics); END IF;
  IF NEW.chemistry IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.chemistry); END IF;
  IF NEW.physical_education IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.physical_education); END IF;
  IF NEW.ire IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.ire); END IF;
  IF NEW.history IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.history); END IF;
  IF NEW.geography IS NOT NULL THEN subject_count := subject_count + 1; total_points := total_points + public.marks_to_points(NEW.geography); END IF;

  NEW.total := subject_total;
  NEW.points := total_points;

  IF subject_count > 0 THEN
    avg_marks := subject_total::numeric / subject_count;
    IF avg_marks >= 80 THEN computed_grade := 'A';
    ELSIF avg_marks >= 70 THEN computed_grade := 'B';
    ELSIF avg_marks >= 60 THEN computed_grade := 'C';
    ELSIF avg_marks >= 50 THEN computed_grade := 'D';
    ELSE computed_grade := 'E';
    END IF;
  ELSE
    computed_grade := 'E';
  END IF;

  NEW.grade := computed_grade;
  RETURN NEW;
END;
$function$;

UPDATE public.results SET updated_at = updated_at;