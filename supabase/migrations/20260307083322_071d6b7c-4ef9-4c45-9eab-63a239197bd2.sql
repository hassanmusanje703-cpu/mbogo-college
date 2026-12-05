
-- Trigger function to auto-calculate total, grade on results insert/update
CREATE OR REPLACE FUNCTION public.calculate_result_totals()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  subject_total integer;
  subject_count integer;
  avg_marks numeric;
  computed_grade text;
BEGIN
  -- Calculate total from all non-null subjects
  subject_total := COALESCE(NEW.math, 0) + COALESCE(NEW.english, 0) + COALESCE(NEW.biology, 0) + 
                   COALESCE(NEW.physics, 0) + COALESCE(NEW.chemistry, 0) + COALESCE(NEW.physical_education, 0) + 
                   COALESCE(NEW.ire, 0) + COALESCE(NEW.history, 0) + COALESCE(NEW.geography, 0);
  
  -- Count non-null subjects
  subject_count := 0;
  IF NEW.math IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.english IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.biology IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.physics IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.chemistry IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.physical_education IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.ire IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.history IS NOT NULL THEN subject_count := subject_count + 1; END IF;
  IF NEW.geography IS NOT NULL THEN subject_count := subject_count + 1; END IF;

  NEW.total := subject_total;

  -- Calculate grade based on average
  IF subject_count > 0 THEN
    avg_marks := subject_total::numeric / subject_count;
    IF avg_marks >= 80 THEN computed_grade := 'A';
    ELSIF avg_marks >= 60 THEN computed_grade := 'B';
    ELSIF avg_marks >= 40 THEN computed_grade := 'C';
    ELSIF avg_marks >= 20 THEN computed_grade := 'D';
    ELSE computed_grade := 'E';
    END IF;
  ELSE
    computed_grade := 'E';
  END IF;

  NEW.grade := computed_grade;
  RETURN NEW;
END;
$function$;

-- Create trigger
CREATE TRIGGER calculate_result_totals_trigger
  BEFORE INSERT OR UPDATE ON public.results
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_result_totals();

-- Function to recalculate positions for a given academic_year + term
CREATE OR REPLACE FUNCTION public.recalculate_positions()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  -- Update positions for all results in the same academic year and term
  WITH ranked AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY total DESC) as pos
    FROM public.results
    WHERE academic_year_id = NEW.academic_year_id AND term = NEW.term
  )
  UPDATE public.results r
  SET position = ranked.pos
  FROM ranked
  WHERE r.id = ranked.id;

  RETURN NULL;
END;
$function$;

-- Create trigger (AFTER so totals are already calculated)
CREATE TRIGGER recalculate_positions_trigger
  AFTER INSERT OR UPDATE ON public.results
  FOR EACH ROW
  EXECUTE FUNCTION public.recalculate_positions();
