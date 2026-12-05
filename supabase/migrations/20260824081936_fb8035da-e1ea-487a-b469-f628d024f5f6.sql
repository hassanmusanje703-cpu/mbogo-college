-- Add education level to student profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'O';

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_level_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_level_check CHECK (level IN ('O','A'));

-- O-Level (UCE) grade scale: 70-100 A, 60-69 B, 50-59 C, 45-49 D, 40-44 E, below 40 F
CREATE OR REPLACE FUNCTION public.marks_to_grade_olevel(_marks integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN _marks IS NULL THEN NULL
    WHEN _marks >= 70 THEN 'A'
    WHEN _marks >= 60 THEN 'B'
    WHEN _marks >= 50 THEN 'C'
    WHEN _marks >= 45 THEN 'D'
    WHEN _marks >= 40 THEN 'E'
    ELSE 'F'
  END
$$;

-- A-Level grade scale: 80-100 A, 70-79 B, 60-69 C, 50-59 D, 0-49 E
CREATE OR REPLACE FUNCTION public.marks_to_grade_alevel(_marks integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN _marks IS NULL THEN NULL
    WHEN _marks >= 80 THEN 'A'
    WHEN _marks >= 70 THEN 'B'
    WHEN _marks >= 60 THEN 'C'
    WHEN _marks >= 50 THEN 'D'
    ELSE 'E'
  END
$$;

-- Level-aware totals / points / grade calculation
CREATE OR REPLACE FUNCTION public.calculate_result_totals()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
DECLARE
  subject_total integer;
  subject_count integer;
  total_points integer;
  avg_marks numeric;
  computed_grade text;
  student_level text;
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(p.level, 'O') INTO student_level
  FROM public.profiles p WHERE p.id = NEW.student_id;
  student_level := COALESCE(student_level, 'O');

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

  IF subject_count > 0 THEN
    avg_marks := subject_total::numeric / subject_count;
  ELSE
    avg_marks := 0;
  END IF;

  IF student_level = 'A' THEN
    NEW.points := total_points;
    computed_grade := CASE WHEN subject_count > 0 THEN public.marks_to_grade_alevel(round(avg_marks)::integer) ELSE 'E' END;
  ELSE
    NEW.points := NULL;
    computed_grade := CASE WHEN subject_count > 0 THEN public.marks_to_grade_olevel(round(avg_marks)::integer) ELSE 'F' END;
  END IF;

  NEW.grade := computed_grade;
  RETURN NEW;
END;
$function$;

-- Recalculate existing results with the level-aware logic
UPDATE public.results SET updated_at = now();